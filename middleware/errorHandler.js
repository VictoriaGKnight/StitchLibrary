const {
    ValidationError,
    ForeignKeyConstraintError,
    UniqueConstraintError
} = require('sequelize');

// Centralized error handling middleware
function errorHandler(error, req, res, next) {
    if (res.headersSent) {
        return next(error);
    }

    // Handle invalid JSON
    if (error.type === 'entity.parse.failed') {
        return res.status(400).json({
            error: 'Invalid JSON in request body.'
        });
    }

    // Handle invalid database relationships
    if (error instanceof ForeignKeyConstraintError) {
        return res.status(400).json({
            error: 'A referenced resource does not exist or the operation violates a database relationship.'
        });
    }

    // Handle duplicate records
    if (error instanceof UniqueConstraintError) {
        return res.status(409).json({
            error: 'A record with this value already exists.'
        });
    }

    // Handle Sequelize validation errors
    if (error instanceof ValidationError) {
        return res.status(400).json({
            error: 'Validation failed.',
            details: error.errors.map(item => ({
                field: item.path,
                message: item.message
            }))
        });
    }

    // Handle other client errors
    if (error.status >= 400 && error.status < 500) {
        return res.status(error.status).json({
            error: error.message
        });
    }

    // Handle unexpected server errors
    console.error('Server error:', error);

    res.status(500).json({
        error: 'Internal server error.'
    });
}

// Handle requests to nonexistent endpoints
function notFound(req, res) {
    res.status(404).json({
        error: 'Endpoint not found.',
        method: req.method,
        path: req.originalUrl
    });
}

module.exports = {
    errorHandler,
    notFound
};