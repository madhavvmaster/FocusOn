import cookieParser from "cookie-parser";
import cors from 'cors';
import express from 'express';
import mongoose from "mongoose";
import { config } from './config/env.js';
import { errorHandler, notFound } from "./middleware/errorHandler.js";

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', config.trustProxy);

app.use(cors({
    origin: config.clientOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'X-Requested-With'],
    maxAge: 600,
}));

app.use(express.json({ limit: '10kb' }));
app.use(cookieParser);

app.get('/api/health', (req, res) => {
    const isConnected = mongoose.connection.readyState === 1;
    res.status(isConnected ? 200 : 500).json({ status: isConnected ? 'ok' : 'unavailable' });
});

app.use(notFound);
app.use(errorHandler);

export default app;