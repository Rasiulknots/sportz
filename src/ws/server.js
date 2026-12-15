import { WebSocket, WebSocketServer } from 'ws';

const matchSubscribers = new Map();

function sendJson(ws, payload) {
    if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(payload));
    }
}

function subscribe(matchId, ws) {
    if (!matchSubscribers.has(matchId)) {
        matchSubscribers.set(matchId, new Set());
    }

    matchSubscribers.get(matchId).add(ws);
}

function unsubscribe(matchId, ws) {
    const subscribers = matchSubscribers.get(matchId);

    if (!subscribers) return;

    subscribers.delete(ws);

    if (subscribers.size === 0) {
        matchSubscribers.delete(matchId);
    }
}

function cleanSubscriptions(ws) {
    for (const matchId of ws.subscriptions) {
        unsubscribe(matchId, ws);
    }

    ws.subscriptions.clear();
}

function broadcastToMatch(matchId, payload) {
    const subscribers = matchSubscribers.get(matchId);

    if (!subscribers) return;

    for (const client of subscribers) {
        sendJson(client, payload);
    }
}

function handleMessage(ws, data) {
    let message;

    try {
        message = JSON.parse(data.toString());
    } catch {
        sendJson(ws, {
            type: 'error',
            message: 'Invalid JSON',
        });
        return;
    }

    if (
        !message ||
        typeof message !== 'object' ||
        !Number.isInteger(message.matchId) ||
        message.matchId <= 0
    ) {
        sendJson(ws, {
            type: 'error',
            message: 'Invalid message payload',
        });
        return;
    }

    if (message.type === 'subscribe') {
        subscribe(message.matchId, ws);
        ws.subscriptions.add(message.matchId);

        sendJson(ws, {
            type: 'subscribed',
            matchId: message.matchId,
        });

        return;
    }

    if (message.type === 'unsubscribe') {
        unsubscribe(message.matchId, ws);
        ws.subscriptions.delete(message.matchId);

        sendJson(ws, {
            type: 'unsubscribed',
            matchId: message.matchId,
        });

        return;
    }

    sendJson(ws, {
        type: 'error',
        message: 'Unknown message type',
    });
}

/**
 * Attach WebSocket server to an existing HTTP server.
 * @param {import('node:http').Server} server
 */
export function attachWebSocketServer(server) {
    const wss = new WebSocketServer({
        server,
        path: '/ws',
    });

    wss.on('connection', (ws) => {
        console.log('WebSocket client connected');

        ws.subscriptions = new Set();

        sendJson(ws, {
            type: 'welcome',
            message: 'Connected to Sportz WebSocket server',
        });

        ws.on('message', (data) => {
            handleMessage(ws, data);
        });

        ws.on('close', () => {
            console.log('WebSocket client disconnected');
            cleanSubscriptions(ws);
        });

        ws.on('error', (error) => {
            console.error('WebSocket client error:', error);
        });
    });

    // Broadcast match creation to all connected clients.
    function broadcastMatchCreated(matchData) {
        const payload = {
            type: 'MATCH_CREATED',
            data: matchData,
            timestamp: new Date().toISOString(),
        };

        for (const client of wss.clients) {
            sendJson(client, payload);
        }
    }

    // Broadcast new commentary only to clients subscribed to that match.
    function broadcastCommentary(matchId, comment) {
        broadcastToMatch(matchId, {
            type: 'COMMENTARY_CREATED',
            matchId,
            data: comment,
            timestamp: new Date().toISOString(),
        });
    }

    return {
        wss,
        broadcastMatchCreated,
        broadcastCommentary,
    };
}