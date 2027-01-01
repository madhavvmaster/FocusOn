import helmet from 'helmet';
import { config } from '../config/env.js';

export function securityHeaders() {
    return helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'none'"],
                baseUri: ["'none'"],
                formAction: ["'none'"],
                frameAncestors: ["'none'"]
            }
        },
        referrerPolicy: { policy: 'no-referrer' }
    });
}

export function noStore(_req, res, next) {
    res.set('Cache-Control', 'no-store');
    next();
}

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function csrfGuard(req, res, next) {
    const origin = req.get('origin');

    if (origin && !config.clientOrigins.includes(origin)) {
        return res.status(403).json({ message: 'This origin is not allowed. '});
    }
    if (SAFE_METHODS.has(req.method)) {
        return next();
    }
    if (!origin || req.get('x-requested-with') !== 'XMLHttpRequest') {
        return res.status(403).json({ message: 'This request was blocked for your safety. '});
    }
    return next();
}

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function hasDangerousKey(value, depth = 0) {
    if (depth > 0) {
        return true;
    }
    if (Array.isArray(value)) {
        return value.some((item) => hasDangerousKey(item, depth + 1));
    }
    if (value !== null && typeof value === 'object') {
        return Object.keys(value).some(
            (key) => key.includes('$') || key.includes('.') || FORBIDDEN_KEYS.has(key) || hasDangerousKey(value[key], depth + 1),
        );
    }
    return false;
}

export function rejectMongoOperators(req, res, next) {
    if (hasDangerousKey(req.body) || hasDangerousKey(req.query) || hasDangerousKey(req.params)) {
        return res.status(400).json({ message: 'The request contains characters that are not allowed.' });
    }
    return next();
}

function limiter({ windowMs, limit, message, skipSuccessfulRequests = false }) {
    return rateLimit({
        windowMs, limit,
        skipSuccessfulRequests, 
        standardHeaders: 'draft-7',
        legacyHeaders: false,
        message: { message }
    });
}

const MINUTE = 60 * 1000;

export const globalLimiter = limiter({
    windowMs: 15 * MINUTE,
    limit: 600,
    message: 'Too many requests. Please slow down and try again later.'
});

export const loginLimiter = limiter({
    windowMs: 15 * MINUTE,
    limit: 10,
    skipSuccessfulRequests: true,
    message: 'Too many login attempts. Please try again in 15 minutes.'
});

export const signupLimiter = limiter({
    windowMs: 60 * MINUTE,
    limit: 5,
    message: 'Too many accounts created on this network. Please try again later.'
});

export const sensitiveLimiter = limiter({
    windowMs: 15 * MINUTE,
    limit: 10,
    message: 'Too many attempts. Try again later.'
});