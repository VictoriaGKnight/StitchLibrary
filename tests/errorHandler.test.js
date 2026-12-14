const request = require('supertest');
const express = require('express');
const app = require('../server');
const { sequelize } = require('../database/setup');
const { errorHandler } = require('../middleware/errorHandler');

// Close the database connection after testing
afterAll(async () => {
    await sequelize.close();
});

describe('General API and Error Handling', () => {

    // Test the welcome endpoint
    test('GET / returns API information', async () => {
        const response = await request(app)
            .get('/');

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe(
            'Welcome to the StitchLibrary API!'
        );
        expect(response.body.version).toBe('1.0.0');
        expect(response.body.endpoints).toBeDefined();
    });

    // Test nonexistent endpoints
    test('Unknown endpoint returns 404', async () => {
        const response = await request(app)
            .get('/api/unknown');

        expect(response.statusCode).toBe(404);
        expect(response.body.error).toBe('Endpoint not found.');
        expect(response.body.method).toBe('GET');
        expect(response.body.path).toBe('/api/unknown');
    });

    // Test malformed JSON
    test('Invalid JSON returns 400', async () => {
        const response = await request(app)
            .post('/api/patterns')
            .set('Content-Type', 'application/json')
            .send('{"name": "Test Pattern" "category": "Bags"}');

        expect(response.statusCode).toBe(400);
        expect(response.body.error).toBe(
            'Invalid JSON in request body.'
        );
    });

    // Test unexpected server errors
    test('Unexpected server error returns 500', async () => {
        const testApp = express();

        // Create an intentional error in a temporary application
        testApp.get('/test-error', (req, res, next) => {
            next(new Error('Simulated server error'));
        });

        testApp.use(errorHandler);

        // Suppress the expected error log during testing
        const consoleSpy = jest
            .spyOn(console, 'error')
            .mockImplementation(() => {});

        try {
            const response = await request(testApp)
                .get('/test-error');

            expect(response.statusCode).toBe(500);
            expect(response.body.error).toBe(
                'Internal server error.'
            );
            expect(consoleSpy).toHaveBeenCalled();
        } finally {
            consoleSpy.mockRestore();
        }
    });

});

