const jwt = require('jsonwebtoken');
const { User, RevokedToken } = require('../database/setup');

// Verify JWT authentication tokens
async function authenticateToken(req, res, next) {
    try {
        const authHeader = req.headers.authorization;

        // Verify that an authorization header was provided
        if (!authHeader) {
            return res.status(401).json({
                error: 'Authentication token is required.'
            });
        }

        // Extract the Bearer token
        const parts = authHeader.trim().split(/\s+/);

        if (
            parts.length !== 2 ||
            parts[0].toLowerCase() !== 'bearer' ||
            !parts[1]
        ) {
            return res.status(401).json({
                error: 'Invalid authorization header format.'
            });
        }

        const token = parts[1];

        // Verify the token signature and expiration
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            {
                algorithms: ['HS256']
            }
        );

        // Validate required token information
        if (
            !Number.isInteger(decoded.id) ||
            decoded.id <= 0 ||
            typeof decoded.jti !== 'string' ||
            !Number.isInteger(decoded.exp)
        ) {
            return res.status(401).json({
                error: 'Invalid authentication token.'
            });
        }
        
        // Check whether the token has been revoked
        const revokedToken = await RevokedToken.findByPk(decoded.jti);

        if (revokedToken) {
            return res.status(401).json({
                error: 'Authentication token has been revoked.'
            });
        }
        
        // Verify that the user still exists
        const user = await User.findByPk(decoded.id);

        if (!user) {
            return res.status(401).json({
                error: 'User account no longer exists.'
            });
        }

        // Attach authenticated user and token information
        req.user = user;
        req.token = decoded;

        next();
    } catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
            return res.status(401).json({
                error: 'Authentication token has expired.'
            });
        }

        if (error instanceof jwt.JsonWebTokenError) {
            return res.status(401).json({
                error: 'Invalid authentication token.'
            });
        }

        next(error);
    }
}

module.exports = { authenticateToken };