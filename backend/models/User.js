import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import validator from 'validator';
import { passwordProblem } from '../lib/validate.js';

const BCRYPT_ROUNDS = 12;
const MAX_FAILED_LOGINS = 5;
const LOCK_MINUTES = 15;

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Your name is required.'],
            trim: true,
            maxLength: [80, 'Your name must be 80 characters or fewer.']
        },
        email: {
            type: String,
            required: [true, 'Your email is required.'],
            trim: true,
            lowercase: true,
            unique: true,
            maxLength: [254, 'That email address is too long.'],
            validate: {
                validator: (value) => validator.isEmail(value),
                message: 'Enter a valid email address' 
            }
        },
        role: {
            type: String,
            enum: ['user', 'admin'],
            default: 'user'
        },
        passwordHash: {
            type: String,
            required: true,
            select: false
        },
        failedLoginCount: {
            type: Number,
            default: 0,
            select: false
        },
        lockUntil: {
            type: Date,
            default: null,
            select: false
        },
    }, 
    { timestamps: true }
);

userSchema.virtual('password').set(function setPassword(password) {
    this.$locals.password = password;
});

userSchema.pre('validate', async function hashPassword() {
    const password = this.$locals.password;

    if (password === undefined) {
        if (this.isNew) {
            this.invalidate('password', 'Password is required.');
        }
        return;
    }

    const problem = passwordProblem(password, { name: this.name, email: this.email });
    if (problem) {
        this.invalidate('password', problem);
        return;
    }

    this.passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    this.$locals.password = undefined;
});

userSchema.methods.verifyPassword = async function verifyPassword(password) {
    if (!this.passwordHash) {
        throw new Error('Select passwordHash before verifying the password.');
    } 
    return bcrypt.compare(password, this.passwordHash);
};

userSchema.methods.isLocked = function isLocked() {
    return Boolean(this.lockUntil && this.lockUntil.getTime() > Date.now());
};

userSchema.methods.registerFailedLogin = async function registerFailedLogin() {
    const attempts = (this.failedLoginCount || 0) + 1;
    const update = attempts >= MAX_FAILED_LOGINS
        ? { failedLoginCount: 0, lockUntil: new Date(Date.now() + LOCK_MINUTES * 60 * 1000) }
        : { failedLoginCount: attempts };
    await this.constructor.updateOne({ _id: this._id }, { $set: update });
};

userSchema.methods.clearFailedLogins = async function clearFailedLogins() {
    if (!this.failedLoginCount && !this.lockUntil) {
        return ;
    }
    await this.constructor.updateOne(
        { _id: this._id },
        { $set: { failedLoginCount: 0, lockUntil: null } }
    );
};

export default mongoose.model('User', userSchema);