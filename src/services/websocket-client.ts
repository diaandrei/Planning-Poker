export interface WebSocketMessage {
    type: string;
    payload?: any;
}

export class WebSocketClient {
  private ws: WebSocket | null = null;
  private reconnectTimer: number | null = null;
  private heartbeatInterval: number | null = null;
  private url: string = '';
  private stopped = false;
  public isConnected = false;

  private onOpenCb?: () => void;
  private onCloseCb?: () => void;
  private onMessageCb?: (data: any) => void;

  onOpen(cb: () => void): this { this.onOpenCb = cb; return this; }
  onClose(cb: () => void): this { this.onCloseCb = cb; return this; }
  onMessage(cb: (data: any) => void): this { this.onMessageCb = cb; return this; }

  connect(url: string): void {
    this.url = url;
    this.stopped = false;
    this._open();
  }

  private _open(): void {
    if (this.ws || this.stopped) return;

    console.log('[WS] Connecting to', this.url);
    const ws = new WebSocket(this.url);
    this.ws = ws;

    ws.onopen = () => {
      console.log('[WS] Open');
      this.isConnected = true;
      this._startHeartbeat();
      this.onOpenCb?.();
    };

    ws.onmessage = (ev) => {
      try {
        this.onMessageCb?.(JSON.parse(ev.data));
      } catch (e) {
        console.error('[WS] Parse error', e);
      }
    };

    ws.onclose = () => {
      console.log('[WS] Closed');
      this.isConnected = false;
      this.ws = null;
      this._stopHeartbeat();
      this.onCloseCb?.();
      if (!this.stopped) {
        this.reconnectTimer = window.setTimeout(() => this._open(), 3000);
      }
    };

    ws.onerror = (e) => {
      console.error('[WS] Error', e);
      // onclose will fire after onerror, handles reconnect
    };
  }

  send(type: string, payload?: any): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      console.warn('[WS] send failed — not open. type:', type);
      return false;
    }
    this.ws.send(JSON.stringify({ type, payload }));
    return true;
  }

  disconnect(): void {
    console.log('[WS] Disconnecting');
    this.stopped = true;
    if (this.reconnectTimer) { clearTimeout(this.reconnectTimer); this.reconnectTimer = null; }
    this._stopHeartbeat();
    if (this.ws) {
      this.ws.onclose = null; // prevent reconnect loop
      this.ws.close();
      this.ws = null;
    }
    this.isConnected = false;
  }

  private _startHeartbeat(): void {
    this._stopHeartbeat();
    this.heartbeatInterval = window.setInterval(() => {
      this.send('ping');
    }, 25000);
  }

  private _stopHeartbeat(): void {
    if (this.heartbeatInterval) { clearInterval(this.heartbeatInterval); this.heartbeatInterval = null; }
  }
}