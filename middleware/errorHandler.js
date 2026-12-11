const {
    ValidationError,
    ForeignKeyConstraintError,
    UniqueConstraintError
} = require('sequelize');

// Centralized error-handling middleware
function errorHandler(error, req, res, next) {

    // Allow Express to handle errors if a response has already started
    if (res.headersSent) {
        return next(error);
    }

    // Handle invalid JSON request bodies
    if (error.type === 'entity.parse.failed') {
        return res.status(400).json({
            error: 'Invalid JSON in request body.'
        });
    }

    // Handle invalid foreign key references
    if (error instanceof ForeignKeyConstraintError) {
        return res.status(400).json({
            error: 'The referenced sewing pattern or embroidery design does not exist.'
        });
    }

    // Handle duplicate values
    if (error instanceof UniqueConstraintError) {
        return res.status(400).json({
            error: 'A record with this value already exists.'
        });
    }

    // Handle Sequelize validation errors
    if (error instanceof ValidationError) {
        return res.status(400).json({
            error: 'Validation failed.',
            details: error.errors.map((item) => ({
                field: item.path,
                message: item.message
            }))
        });
    }

    // Handle other client request errors
    if (error.status >= 400 && error.status < 500) {
        return res.status(error.status).json({
            error: error.message
        });
    }

    // Log unexpected errors for debugging
    console.error('Server error:', error);

    // Return a generic response for unexpected errors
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