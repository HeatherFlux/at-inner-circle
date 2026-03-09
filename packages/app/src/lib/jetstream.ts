const JETSTREAM_URL = "wss://jetstream2.us-east.bsky.network/subscribe";

export interface JetstreamOptions {
  wantedCollections?: string[];
  wantedDids?: string[];
  onEvent: (event: unknown) => void;
  onError?: (error: Event) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
}

export class JetstreamClient {
  private ws: WebSocket | null = null;
  private options: JetstreamOptions;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private closed = false;

  constructor(options: JetstreamOptions) {
    this.options = options;
  }

  connect(): void {
    if (this.closed) return;

    const params = new URLSearchParams();
    if (this.options.wantedCollections) {
      for (const c of this.options.wantedCollections) {
        params.append("wantedCollections", c);
      }
    }
    if (this.options.wantedDids) {
      for (const d of this.options.wantedDids) {
        params.append("wantedDids", d);
      }
    }

    const url = `${JETSTREAM_URL}?${params.toString()}`;
    this.ws = new WebSocket(url);

    this.ws.onopen = () => {
      this.reconnectAttempts = 0;
      this.options.onConnect?.();
    };

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        this.options.onEvent(data);
      } catch {
        // Invalid JSON
      }
    };

    this.ws.onerror = (event) => {
      this.options.onError?.(event);
    };

    this.ws.onclose = () => {
      this.options.onDisconnect?.();
      this.scheduleReconnect();
    };
  }

  private scheduleReconnect(): void {
    if (this.closed || this.reconnectAttempts >= this.maxReconnectAttempts)
      return;

    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);
    this.reconnectAttempts++;

    this.reconnectTimer = setTimeout(() => {
      this.connect();
    }, delay);
  }

  close(): void {
    this.closed = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}
