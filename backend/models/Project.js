import mongoose from "mongoose";

const projectSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true
        },
        name: {
            type: String,
            required: [true, 'Enter a project name.'],
            trim: true,
            maxLength: [80, 'A project name can have up to 80 characters.']
        },
        description: {
            type: String,
            trime: true,
            maxLength: [500, 'A description can have up to 500 characters.'],
            default: ' '
        },
        isArchived: {
            type: Boolean,
            default: false
        }
    },
    { timestamps: true }
);

projectSchema.index(
    { 
        user: 1, 
        name: 1 
    },
    {
        unique: true,
        collation: {
            locale: 'en', 
            strength: 2
        },
        partialFilterExpression: {
            isArchived: false
        }
    }
);

export default mongoose.model('Project', projectSchema);