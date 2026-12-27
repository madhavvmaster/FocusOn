import 'dotenv/config';

const isProd = process.env.NODE_ENV === 'production';

const required = name => {
    const value = process.env[name];
    if (!value) {
        throw new Error(`Missing environment variable: ${name}.`);
    }
    return value;
}

const jwtSecret = required('JWT_SECRET');
if (Buffer.byteLength(jwtSecret, 'utf-8') < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long.');
}

const clientOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

if (isProd && clientOrigins.some((origin) => !origin.startsWith('https://'))) {
    throw new Error('In production every CLIENT_ORIGIN must start with https://.');
}

const allowedSameSite = ['strict', 'lax', 'none'];
const cookieSameSite = (process.env.AUTH_COOKIE_SAME_SITE || 'strict').toLowerCase();
if (!allowedSameSite.includes(cookieSameSite)) {
    throw new Error('AUTH_COOKIE_SAME_SITE must be strict, lax or none.');
}

export const config = Object.freeze({
    isProd,
    port: Number(process.env.PORT || 5000),
    mongoUri: required('MONGO_URI'),
    jwtSecret,
    clientOrigins,
    cookieSameSite,
    trustProxy: Number(process.env.TRUST_PROXY || 0)
});