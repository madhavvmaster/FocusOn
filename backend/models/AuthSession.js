import mongoose from "mongoose";

const authSessionSchema = new mongoose.Schema(
    {
        jti: {
            type: String,
            required: true,
            unique: true
        },
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true
        },
        userAgent: {
            type: String,
            maxLength: 300,
            default: ''
        },
        expiresAt: {
            type: Date,
            required: true,
            index: { expires: 0 }
        },
    }, { timestamps: true }
);

export default mongoose.model('AuthSession', authSessionSchema);