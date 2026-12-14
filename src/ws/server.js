
import { WebSocket, WebSocketServer } from 'ws';

/**
 * Attach WebSocket server to an existing HTTP server.
 * @param {import('node:http').Server} server
 * @returns {{ wss: WebSocketServer, broadcastMatchCreated: Function }}
 */
export function attachWebSocketServer(server) {
    // Attach WebSocket server to the existing HTTP server
    const wss = new WebSocketServer({
        server,
        path: '/ws',
    });

    // Handle new WebSocket connections
    wss.on('connection', (ws) => {
        console.log('WebSocket client connected');

        ws.on('message', (message) => {
            try {
                const data = JSON.parse(message.toString());
                console.log('Received WebSocket message:', data);
            } catch (err) {
                console.error('Invalid WebSocket message:', err);
            }
        });

        ws.on('close', () => {
            console.log('WebSocket client disconnected');
        });

        ws.on('error', (err) => {
            console.error('WebSocket client error:', err);
        });
    });

    // Broadcast match creation to connected clients
    const broadcastMatchCreated = (matchData) => {
        const message = JSON.stringify({
            type: 'MATCH_CREATED',
            data: matchData,
            timestamp: new Date().toISOString(),
        });

        wss.clients.forEach((client) => {
            if (client.readyState === WebSocket.OPEN) {
                client.send(message, (err) => {
                    if (err) {
                        console.error('WebSocket broadcast failed:', err);
                    }
                });
            }
        });

        console.log('Broadcasting MATCH_CREATED event');
    };

    return {
        wss,
        broadcastMatchCreated,
    };
}
