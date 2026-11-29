import type { Server as HttpServer } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';

interface ClientSubscription {
  ws: WebSocket;
  rooms: Set<string>;
}

const clients = new Set<ClientSubscription>();

export function attachWebSocketServer(server: HttpServer): WebSocketServer {
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('error', (err) => {
    console.warn('[SmartQueue][WS] WebSocket server error:', err instanceof Error ? err.message : err);
  });

  wss.on('connection', (ws, req) => {
    const sub: ClientSubscription = { ws, rooms: new Set<string>() };
    clients.add(sub);

    try {
      const url = new URL(req.url || '/ws', 'http://localhost');
      const branchId = url.searchParams.get('branchId');
      const tokenId = url.searchParams.get('tokenId');
      const userId = url.searchParams.get('userId');
      if (branchId) sub.rooms.add(`branch:${branchId}`);
      if (tokenId) sub.rooms.add(`token:${tokenId}`);
      if (userId) sub.rooms.add(`user:${userId}`);
    } catch {
      // Ignore malformed query
    }

    try {
      ws.send(JSON.stringify({ event: 'ws:connected', timestamp: new Date().toISOString() }));
    } catch {
      clients.delete(sub);
    }

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as { action?: string; room?: string };
        if (msg.action === 'subscribe' && typeof msg.room === 'string' && msg.room.length <= 128) {
          sub.rooms.add(msg.room);
        } else if (msg.action === 'unsubscribe' && typeof msg.room === 'string') {
          sub.rooms.delete(msg.room);
        }
      } catch {
        // Ignore malformed frame
      }
    });

    ws.on('error', () => {
      clients.delete(sub);
    });

    ws.on('close', () => {
      clients.delete(sub);
    });
  });

  return wss;
}

export function broadcastToRoom(room: string, event: string, payload: unknown): void {
  const message = JSON.stringify({ event, room, payload, timestamp: new Date().toISOString() });
  for (const client of clients) {
    if (client.ws.readyState === WebSocket.OPEN && client.rooms.has(room)) {
      try {
        client.ws.send(message);
      } catch {
        clients.delete(client);
      }
    }
  }
}

export function getConnectedClientCount(): number {
  return clients.size;
}
