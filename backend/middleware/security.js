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