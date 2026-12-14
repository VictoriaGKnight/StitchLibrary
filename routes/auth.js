const express = require('express');
const bcrypt = require('bcrypt');
const { User, RevokedToken } = require('../database/setup');
const jwt = require('jsonwebtoken');
const { randomUUID } = require('crypto');
const { authenticateToken } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/authorize');

const router = express.Router();

// POST /api/register - Register a new user
router.post('/register', async (req, res, next) => {
    try {
        const { name, email, password } = req.body || {};

        // Validate required fields
        if (
            typeof name !== 'string' ||
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !name.trim() ||
            !email.trim()
        ) {
            return res.status(400).json({
                error: 'Name, email, and password are required.'
            });
        }

        // Validate password length
        if (password.length < 8) {
            return res.status(400).json({
                error: 'Password must be at least 8 characters long.'
            });
        }

        // Prevent bcrypt password truncation
        if (Buffer.byteLength(password, 'utf8') > 72) {
            return res.status(400).json({
                error: 'Password must not exceed 72 bytes.'
            });
        }

        // Normalize user information
        const normalizedName = name.trim();
        const normalizedEmail = email.trim().toLowerCase();

        // Check whether the email is already registered
        const existingUser = await User.findOne({
            where: { email: normalizedEmail }
        });

        if (existingUser) {
            return res.status(409).json({
                error: 'An account with this email already exists.'
            });
        }

        // Securely hash the password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Create the user with the default member role
        const user = await User.create({
            name: normalizedName,
            email: normalizedEmail,
            password: hashedPassword,
            role: 'member'
        });

        // Return user information without the password
        res.status(201).json({
            message: 'User registered successfully.',
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        next(error);
    }
});

// POST /api/login - Authenticate a user
router.post('/login', async (req, res, next) => {
    try {
        const { email, password } = req.body || {};

        // Validate required fields
        if (
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !email.trim() ||
            !password ||
            Buffer.byteLength(password, 'utf8') > 72
        ) {
            return res.status(400).json({
                error: 'A valid email and password are required.'
            });
        }

        // Normalize the email address
        const normalizedEmail = email.trim().toLowerCase();

        // Retrieve the user, including their hashed password
        const user = await User.unscoped().findOne({
            where: { email: normalizedEmail }
        });

        if (!user) {
            return res.status(401).json({
                error: 'Invalid email or password.'
            });
        }

        // Verify the password
        const validPassword = await bcrypt.compare(
            password,
            user.password
        );

        if (!validPassword) {
            return res.status(401).json({
                error: 'Invalid email or password.'
            });
        }

        // Generate a signed JWT
        const token = jwt.sign(
            {
                id: user.id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                algorithm: 'HS256',
                expiresIn: process.env.JWT_EXPIRES_IN || '24h',
                jwtid: randomUUID()
            }
        );

        // Return the token and safe user information
        res.status(200).json({
            message: 'Login successful.',
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        next(error);
    }
});

// GET /api/profile - Retrieve the authenticated user's profile
router.get('/profile', authenticateToken, async (req, res, next) => {
    try {
        res.status(200).json({
            id: req.user.id,
            name: req.user.name,
            email: req.user.email,
            role: req.user.role,
            createdAt: req.user.createdAt,
            updatedAt: req.user.updatedAt
        });
    } catch (error) {
        next(error);
    }
});

// POST /api/logout - Invalidate the current authentication token
router.post('/logout', authenticateToken, async (req, res, next) => {
    try {
        // Store the revoked token identifier and expiration date
        await RevokedToken.findOrCreate({
            where: {
                jti: req.token.jti
            },
            defaults: {
                expiresAt: new Date(req.token.exp * 1000)
            }
        });

        res.status(200).json({
            message: 'Logout successful.'
        });
    } catch (error) {
        next(error);
    }
});

// GET /api/users - Retrieve all registered users (admin only)
router.get(
    '/users',
    authenticateToken,
    authorizeRoles('admin'),
    async (req, res, next) => {
        try {
            const users = await User.findAll({
                attributes: [
                    'id',
                    'name',
                    'email',
                    'role',
                    'createdAt',
                    'updatedAt'
                ],
                order: [['id', 'ASC']]
            });

            res.status(200).json(users);
        } catch (error) {
            next(error);
        }
    }
);

module.exports = router;