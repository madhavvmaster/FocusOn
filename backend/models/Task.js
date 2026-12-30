import mongoose from "mongoose";
import { STATUSES } from "../lib/validate.js";

const taskSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        project: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Project',
            default: null
        },
        title: {
            type: String,
            required: [true, 'Enter a title.'],
            trim: true,
            maxLength: [120, 'A title can have up to 120 characters.']
        },
        notes: {
            type: String,
            trim: true,
            maxLength: [2000, 'Notes can have up to 2000 characters.'],
            default: ''
        },
        status: {
            type: String,
            enum: {
                values: STATUSES,
                message: 'Status must be todo, doing or done.'
            },
            default: 'todo'
        },
        dueDate: {
            type: Date,
            default: null
        },
        completedAt: {
            type: Date,
            default: null
        }
    }, { timestamps: true }
);

taskSchema.index({ user: 1, createdAt: -1 });
taskSchema.index({ user: 1, status: 1 });
taskSchema.index({ user: 1, project: 1 });

export default mongoose.model('Task', taskSchema);