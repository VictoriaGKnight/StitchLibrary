require('dotenv').config();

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
        version: '1.0.0',
        endpoints: {
            patterns: '/api/patterns',
            designs: '/api/designs',
            projects: '/api/projects',
            materials: '/api/materials'
        }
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