export interface WebSocketMessage {
    type: string;
    payload?: any;
}

export class WebSocketClient {
    private ws: WebSocket | null = null;
    private reconnectTimer: number | null = null;
    private heartbeatInterval: number | null = null;
    public isConnected: boolean = false;
    private messageHandlers: ((data: any) => void)[] = [];

    constructor() {}

    connect(url: string): void {
        if (this.ws) return;

        try {
            this.ws = new WebSocket(url);

            this.ws.onopen = () => {
                console.log('[WS] Connected');
                this.isConnected = true;
                this.startHeartbeat();
            };

            this.ws.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    this.handleMessage(data);
                } catch (error) {
                    console.error('[WS] Message parse error:', error);
                }
            };

            this.ws.onclose = () => {
                console.log('[WS] Disconnected');
                this.isConnected = false;
                this.stopHeartbeat();
                this.ws = null;
                
                if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
                this.reconnectTimer = window.setTimeout(() => this.connect(url), 3000);
            };

            this.ws.onerror = (error) => {
                console.error('[WS] Error:', error);
                this.isConnected = false;
            };
        } catch (error) {
            console.error('[WS] Connection failed:', error);
        }
    }

    disconnect(): void {
        if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
        if (this.heartbeatInterval) clearInterval(this.heartbeatInterval);
        
        this.ws?.close();
        this.ws = null;
        this.isConnected = false;
    }

    send(type: string, payload: any): boolean {
        if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
            console.warn('[WS] Not connected');
            return false;
        }

        try {
            this.ws.send(JSON.stringify({ type, payload }));
            return true;
        } catch (error) {
            console.error('[WS] Send error:', error);
            return false;
        }
    }

    onMessage(handler: (data: any) => void): void {
        this.messageHandlers.push(handler);
    }

    private handleMessage(data: any): void {
        for (const handler of this.messageHandlers) {
            handler(data);
        }
    }

    private startHeartbeat(): void {
        this.heartbeatInterval = window.setInterval(() => {
            if (this.ws && this.ws.readyState === WebSocket.OPEN) {
                this.send('ping', {});
            }
        }, 30000);
    }

    private stopHeartbeat(): void {
        if (this.heartbeatInterval) {
            clearInterval(this.heartbeatInterval);
            this.heartbeatInterval = null;
        }
    }
}
