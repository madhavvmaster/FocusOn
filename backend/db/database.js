import mongoose from 'mongoose';
import { config } from '../config/env.js';

mongoose.set('sanitizeFilter', true);
mongoose.set('strictQuery', true);

export default async function connectDB() {
    await mongoose.connect(config.mongoUri, {
        serverSelectionTimeoutMS: 10000
    });
    console.log('MongoDB Connected.');
};