import mongoose from "mongoose";
import { config } from './config/env.js';
import app from './app.js';
import connectDB from "./db/database.js";

let server;

const start = async () => {
    await connectDB();
    server = app.listen(config.port, () => {
        console.log(`Server listening on port ${config.port}`);
    });
}

const shutdown = signal => {
    console.log(`${signal} received. Shutting down.`);
    const forceExit = setTimeout(() => process.exit(1), 10000);
    forceExit.unref();
    server?.close(async () => {
        await mongoose.connection.close();
        process.exit(0);
    });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', (reason) => {
    console.error('Unhandled promise rejection:', reason);
    shutdown('unhandledRejection');
});

try {
    await start();
} catch (error) {
    console.log('Server startup failed:', error);
    process.exitCode = 1;
}