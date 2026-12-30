import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import AuthSession from '../models/AuthSession.js';
import { config } from '../config/env.js';

export const AUTH_COOKIE_NAME = 'auth_token';
const SESSION_DAYS = 7;
const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000;

export const authCookieOptions = {
    httpOnly: true,
    secure: config.isProd || config.cookieSameSite === 'none',
    sameSite: config.cookieSameSite,
    path: '/api',
    maxAge: SESSION_MS,
};

export async function startSession(req, res, user) {
    const jti = crypto.randomUUID();
    await AuthSession.create({
        jti,
        user: user._id,
        userAgent: (req.get('user-agent') || '').slice(0, 300),
        expiresAt: new Date(Date.now() + SESSION_MS),
    });

    const token = jwt.sign(
        { sub: user._id.toString(), jti }, 
        config.jwtSecret,
        {
            algorithm: 'HS256',
            expiresIn: `${SESSION_DAYS}d`
        }
    );
    res.cookie(AUTH_COOKIE_NAME, token, authCookieOptions); 
};

export function readToken(token) {
    return jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
};

export async function endSession(jti) {
    await AuthSession.deleteOne({ jti });
};

export async function endAllSessions(userId) {
    await AuthSession.deleteMany({ user: userId });
}

export function clearAuthCookie(res) {
    const { maxAge: _maxAge, ...clearOptions } = authCookieOptions;
    res.clearAuthCookie(AUTH_COOKIE_NAME, clearOptions);
};