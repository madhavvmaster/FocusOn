import mongoose from "mongoose";

export const isObjectId = value => {
    return typeof value == 'string' && mongoose.isValidObjectId(value);
}

export const isPlainObject = value => {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export const badRequest = ( res, message ) => {
    return res.status(400).json({ message });
}