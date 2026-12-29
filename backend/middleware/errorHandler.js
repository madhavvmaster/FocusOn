export const notFound = (_req, res) => {
    res.status(404).json({ message: 'Route not found.' });
}

export const errorHandler = (error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    if (error.type === 'entity.parse.failed') {
        return res.status(400).json({ message: 'The request body is not valid JSON.' });
    }
    if (error.type === 'entity.too.large') {
        return res.status(413).json({ message: 'The request is too large.' });
    }
    
    if (error.name === 'ValidationError') {
        const first = Object.values(error.errors ?? {})[0];
        return res.status(400).json({ message: first?.message ?? 'Some of the information is not valid.' });
    }

    if (error.name === 'CastError') {
        return res.status(400).json({ message: 'One of the values you sent is not valid.' });
    }

    if (error.code === 11000) {
        const field = Object.keys(error.keyPattern ?? {})[0];
        const message = field === 'email' 
            ? 'An account with this email already exists.'
            : 'An item with this name already exists.';
        return res.status(409).json({ message });
    }

    console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, error);
    return res.status(500).json({ message: 'An unexpected server error occured.' });
}