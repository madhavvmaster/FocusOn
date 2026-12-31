import bcrypt from 'bcrypt';
import { Router } from 'express';
import User from '../models/User.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import requireAuth from '../middleware/requireAuth.js';
import { isPlainObject } from '../lib/errors.js';
import {
    AUTH_COOKIE_NAME,
    clearAuthCookie,
    endAllSessions,
    endSession,
    readToken,
    startSession
} from '../lib/auth.js';
import { loginLimiter, sensitiveLimiter, signupLimiter } from '../middleware/security.js';