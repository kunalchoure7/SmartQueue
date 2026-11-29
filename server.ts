import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { getEnvConfig, logStartupEnvironmentSummary } from './server/env.ts';
import { createApiRouter } from './server/routes.ts';
import { attachWebSocketServer } from './server/ws.ts';

async function startServer() {
  const env = getEnvConfig();
  const app = express();
  const PORT = env.port;

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Basic security headers (preserving iframe embedding compatibility for AI Studio preview)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Mount REST API
  app.use('/api', createApiRouter());

  // Clean JSON 404 for unknown API routes (never fall through to SPA HTML)
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Create shared HTTP server for Express + WebSockets
  const server = http.createServer(app);
  const wss = attachWebSocketServer(server);

  if (!env.isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexHtmlPath = path.join(distDir, 'index.html');
    if (!fs.existsSync(indexHtmlPath)) {
      console.warn(
        '[SmartQueue] Warning: dist/index.html not found in production mode. Run "npm run build" before starting in production.'
      );
    }

    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else if (
            filePath.endsWith('index.html') ||
            filePath.endsWith('sw.js') ||
            filePath.endsWith('manifest.webmanifest')
          ) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );

    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      if (!fs.existsSync(indexHtmlPath)) {
        return res.status(503).json({
          error: 'Frontend bundle not built yet. Run "npm run build" and restart the server.',
        });
      }
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(indexHtmlPath);
    });
  }

  // Global error handler (handles malformed JSON payloads and unexpected route errors cleanly)
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
      return res.status(400).json({ error: 'Malformed JSON request body.' });
    }
    const message = err instanceof Error ? err.message : 'Unexpected server error';
    console.error('[SmartQueue] Unhandled request error:', message);
    if (!res.headersSent) {
      res.status(500).json({
        error: env.isProduction ? 'An unexpected server error occurred. Please try again.' : message,
      });
    }
  });

  server.listen(PORT, '0.0.0.0', () => {
    logStartupEnvironmentSummary();
    console.log(`SmartQueue server listening on http://0.0.0.0:${PORT}`);
  });

  const shutdown = () => {
    wss.close(() => {
      server.close(() => process.exit(0));
    });
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
  process.on('unhandledRejection', (reason) => {
    console.error('[SmartQueue] Unhandled promise rejection:', reason instanceof Error ? reason.message : reason);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SmartQueue server:', err);
  process.exit(1);
});
