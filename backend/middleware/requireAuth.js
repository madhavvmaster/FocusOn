import User from '../models/User.js';
import AuthSession from '../models/AuthSession.js';
import { AUTH_COOKIE_NAME, readToken } from '../lib/auth.js';

const NOT_LOGGED_IN = { message: 'Please log in to continue.' };

export default async function requireAuth(req, res, next) {
    const token = req.cookies?.[AUTH_COOKIE_NAME];
    if (typeof token !== 'string' || !token) {
        return res.status(401).json(NOT_LOGGED_IN);
    }

    let payload;
    try {
        payload = readToken(token);
    } catch {
        res.status(401).json({ message: 'Your session has expired. Please log in again.' });
    }

    if (typeof payload.sub !== 'string' || typeof payload.jti !== 'string'){
        return res.status(401).json(NOT_LOGGED_IN);
    }

    const session = await AuthSession.findOne(
        { 
            jti: payload.jti, 
            user: payload.sub
        }).select('_id');
    if (!session) {
        return res.status(401).json(NOT_LOGGED_IN);
    }

    const user = await User.findById(payload.sub).select('_id name email role');
    if (!user) {
        return res.status(401).json(NOT_LOGGED_IN);
    }

    req.user = user;
    req.auth = { jti: payload.jti };
    return next();
}