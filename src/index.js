import AgentAPI from 'apminsight';
AgentAPI.config();

import express from 'express';
import { createServer } from 'node:http';

import { matchRouter } from './routes/matches.js';
import { attachWebSocketServer } from './ws/server.js';

import { commentaryRouter } from './routes/commentary.js';

const PORT = Number(process.env.PORT || 8000);
const HOST = process.env.HOST || '0.0.0.0';

const app = express();
const server = createServer(app);

// Middleware
app.use(express.json());

// HTTP routes
app.get('/', (req, res) => {
    res.send('Hello from Express server');
});

app.use('/matches', matchRouter);
app.use('/matches/:id/commentary', commentaryRouter);

// WebSocket setup
const { wss, broadcastMatchCreated, broadcastCommentary } =
    attachWebSocketServer(server);

// Make broadcasting available to Express routes
app.locals.broadcastMatchCreated = broadcastMatchCreated;
app.locals.broadcastCommentary = broadcastCommentary;

// Start HTTP server
server.listen(PORT, HOST, () => {
    const baseUrl = HOST === '0.0.0.0'
        ? `http://localhost:${PORT}`
        : `http://${HOST}:${PORT}`;

    console.log(`Server is running at ${baseUrl}`);
    console.log(`WebSocket server is running at ${baseUrl.replace(/^http/, 'ws')}/ws`);
});
