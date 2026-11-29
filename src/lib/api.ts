// In-memory session token (never stored in localStorage or sessionStorage)
let authTokenMemory: string | null = null;

export function setAuthToken(token: string | null) {
  authTokenMemory = token;
}

export function getAuthToken(): string | null {
  return authTokenMemory;
}

export async function apiFetch<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    headers?: Record<string, string>;
  } = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers ?? {}),
  };
  if (authTokenMemory) {
    headers.Authorization = `Bearer ${authTokenMemory}`;
  }

  const res = await fetch(path, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    const message =
      typeof data === 'object' && data !== null && 'error' in data
        ? String((data as { error: string }).error)
        : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export function connectQueueSocket(
  params: { branchId?: string; tokenId?: string; userId?: string },
  onMessage: (event: { event: string; payload: unknown; timestamp: string }) => void,
  onStatusChange?: (status: 'connected' | 'reconnecting' | 'fallback') => void
): () => void {
  let closed = false;
  let ws: WebSocket | null = null;
  let retryTimer: number | null = null;

  const qs = new URLSearchParams();
  if (params.branchId) qs.set('branchId', params.branchId);
  if (params.tokenId) qs.set('tokenId', params.tokenId);
  if (params.userId) qs.set('userId', params.userId);

  const open = () => {
    if (closed) return;
    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      ws = new WebSocket(`${protocol}//${window.location.host}/ws?${qs.toString()}`);

      ws.onopen = () => {
        onStatusChange?.('connected');
      };

      ws.onmessage = (ev) => {
        try {
          const parsed = JSON.parse(String(ev.data)) as { event: string; payload: unknown; timestamp: string };
          onMessage(parsed);
        } catch {
          // Ignore malformed frames
        }
      };

      ws.onerror = () => {
        onStatusChange?.('fallback');
      };

      ws.onclose = () => {
        if (!closed) {
          onStatusChange?.('reconnecting');
          retryTimer = window.setTimeout(open, 4000);
        }
      };
    } catch {
      onStatusChange?.('fallback');
    }
  };

  open();

  return () => {
    closed = true;
    if (retryTimer !== null) window.clearTimeout(retryTimer);
    if (ws) ws.close();
  };
}
