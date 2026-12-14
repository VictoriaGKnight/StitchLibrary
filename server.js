require('dotenv').config();

// Validate required production environment variables
if (process.env.NODE_ENV === 'production') {
    const requiredVariables = [
        'DATABASE_URL',
        'JWT_SECRET'
    ];

    requiredVariables.forEach(variable => {
        if (!process.env[variable]?.trim()) {
            throw new Error(
                `${variable} is required in production.`
            );
        }
    });

    if (Buffer.byteLength(process.env.JWT_SECRET, 'utf8') < 32) {
        throw new Error(
            'JWT_SECRET must be at least 32 bytes in production.'
        );
    }
}

const express = require('express');
const cors = require('cors');
const { initializeDatabase } = require('./database/setup');
const logger = require('./middleware/logger');
const { errorHandler, notFound } = require('./middleware/errorHandler');

// Import resource routes
const patternRoutes = require('./routes/patterns');
const designRoutes = require('./routes/designs');
const projectRoutes = require('./routes/projects');
const materialRoutes = require('./routes/materials');
const authRoutes = require('./routes/auth');
const { createAdmin } = require('./database/createAdmin');

// Initialize Express
const app = express();
const PORT = process.env.PORT || 3000;

// Basic middleware
app.use(cors());
app.use(express.json());
app.use(logger);

// Welcome endpoint
app.get('/', (req, res) => {
    res.status(200).json({
        message: 'Welcome to the StitchLibrary API!',
        version: '2.0.0',
        description: 'A RESTful API for managing sewing patterns, embroidery designs, projects, and material inventory.',
        endpoints: {
            authentication: {
                register: 'POST /api/register',
                login: 'POST /api/login',
                profile: 'GET /api/profile',
                logout: 'POST /api/logout'
            },
            administration: {
                users: 'GET /api/users'
            },
            resources: {
                patterns: '/api/patterns',
                designs: '/api/designs',
                projects: '/api/projects',
                materials: '/api/materials'
            },
            projectMaterials: {
                retrieve: 'GET /api/projects/:id/materials',
                assign: 'POST /api/projects/:id/materials',
                update: 'PUT /api/projects/:id/materials/:materialId',
                remove: 'DELETE /api/projects/:id/materials/:materialId'
            }
        },
        authentication: {
            type: 'Bearer JWT',
            header: 'Authorization: Bearer <token>',
            publicEndpoints: [
                'GET /',
                'POST /api/register',
                'POST /api/login'
            ]
        },
        documentation: 'https://documenter.getpostman.com/view/60184128/2sBYPy1qsV'
    });
});

// Register resource routes
app.use('/api/patterns', patternRoutes);
app.use('/api/designs', designRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/materials', materialRoutes);
app.use('/api', authRoutes);

// Register error handling middleware
app.use(notFound);
app.use(errorHandler);


// Initialize the database before starting the server
async function startServer() {
    try {
        await initializeDatabase();

        // Initialize the production administrator account
        if (process.env.NODE_ENV === 'production') {
            await createAdmin();
        }

        app.listen(PORT, () => {
            console.log(`StitchLibrary API running on port ${PORT}`);
            console.log(`http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('Failed to start server:', error.message);
        process.exitCode = 1;
    }
}

// Start the server only when this file is run directly
if (require.main === module) {
    startServer();
}

// Export the application for automated testing
module.exports = app;