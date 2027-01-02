import bcrypt from 'bcrypt';
import { Router } from 'express';
import User from '../models/User.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import requireAuth from '../middleware/requireAuth.js';
import { isPlainObject } from '../lib/errors.js';
import { COMMON_PASSWORDS } from '../lib/validate.js';
import {
    AUTH_COOKIE_NAME,
    clearAuthCookie,
    endAllSessions,
    endSession,
    readToken,
    startSession
} from '../lib/auth.js';
import { loginLimiter, sensitiveLimiter, signupLimiter } from '../middleware/security.js';

const router = Router();

const DUMMY_HASH = await bcrypt.hash('this-is-not-a-real-password', 12);
const LOGIN_FAILED = {
    message: 'Invalid email or password. Too many wrong tries will lock the account for a while.'
};

function publicUser(user) {
    return {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
    };
}

router.post('/signup', signupLimiter, async (req, res) => {
    const { name, email, password } = isPlainObject(req.body) ? req.body : "";

    if (
        typeof name !== 'string' || !name.trim() ||
        typeof email !== 'string' || !email.trim() ||
        typeof password !== 'string'
    ) {
        return res.status(400).json({ message: 'Name, email, and password are required.' });
    }

    const user = new User({ name: name.trim(), email: email.trim(), password });
    await user.save();
    await startSession(req, res, user);

    return res.status(201).json({ user: publicUser(user) });
});

router.post('/login', loginLimiter, async (req, res) => {
    const { email, password } = isPlainObject(req.body) ? req.body: "";

    if (typeof email !== 'string' || typeof password !== 'string') {
        return res.status(400).json({ message: 'Email and password are required.'});
    }
    if (password.length > 200) {
        return res.status(401).json(LOGIN_FAILED);
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() })
        .select('+passwordHash +failedLoginCount + lockUntil');
    
    if (!user || user.isLocked()) {
        await bcrypt.compare(password, DUMMY_HASH);
        return res.status(401).json(LOGIN_FAILED);
    }

    if (!(await user.verifyPassword(password))) {
        await user.registerFailedLogin();
        return res.status(401).json(LOGIN_FAILED);
    }

    await user.clearFailedLogins();
    await startSession(req, res, user);
    return res.json({ user: publicUser(user) });
});

router.get('/me', requireAuth, (req, res) => {
    res.json({ user: publicUser(req.user) });
})

router.post('/logout', async (req, res) => {
    const token = req.cookies?.[AUTH_COOKIE_NAME];
    if (typeof token === 'string' && token) {
        try {
            await endSession(readToken(token).jti);
        } catch {

        }
    }
    clearAuthCookie(res);
    res.status(204).end();
});

router.post('/logout-all', requireAuth, async (req, res) => {
    await endAllSessions(req.user._id);
    clearAuthCookie(res);
    res.json(204).end();
});

router.patch('/password', requireAuth, sensitiveLimiter, async (req, res) => {
    const { currentPassword, newPassword } = isPlainObject(req.body) ? req.body : "";

    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
        return res.status(400).json({ message: 'Current and New password are required.' });
    }
    if (currentPassword === newPassword || COMMON_PASSWORDS.has(newPassword)) {
        return res.status(400).json({ message: 'Choose a new different password.' });
    }
    
    const user = await User.findById(req.user._id).select('+passwordHash');
    if (!user || !(await user.verifyPassword(currentPassword))) {
        return res.status(401).json({ message: 'Your current password is not correct.' });
    }

    user.password = newPassword;
    await user.save();

    await endAllSessions(user._id);
    await startSession(req, res, user);
    return res.json({ message: 'Password changed. Other devices were logged out.' });
});

router.delete('/me', requireAuth, sensitiveLimiter, async (req, res) => {
    const { password } = isPlainObject(req.body) ? req.body : "";
    if (typeof password !== 'string') {
        return res.status(400).json({ message: 'Enter your password to delete your account. '});
    }

    const user = await User.findById(req.user._id).select('+passwordHash');
    if (!user || !(await user.verifyPassword(currentPassword))) {
        return res.status(401).json({ message: 'Your current password is not correct.' });
    }

    await Promise.all([
        Task.deleteMany({ user: user._id }),
        Project.deleteMany({ user: user._id }),
        endAllSessions(user.id)
    ]);
    await user.deleteOne();

    clearAuthCookie(res);
    return res.status(204).end();
});

export default router;