const request = require('supertest');
const app = require('../server');
const { sequelize, SewingPattern } = require('../database/setup');

// Reset the test database before each test
beforeEach(async () => {
    await sequelize.sync({ force: true });
});

// Close the database connection after testing
afterAll(async () => {
    await sequelize.close();
});

// Sample sewing pattern
const samplePattern = {
    name: 'Test Tote Bag',
    category: 'Bags',
    difficulty: 'Beginner',
    fabricRequirements: '1 yard of cotton fabric',
    fileLocation: 'patterns/tote-bag.pdf',
    notes: 'Test sewing pattern'
};

describe('Sewing Pattern API', () => {

    // Test retrieving all sewing patterns
    test('GET /api/patterns returns all patterns', async () => {
        await SewingPattern.create(samplePattern);

        const response = await request(app)
            .get('/api/patterns');

        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveLength(1);
        expect(response.body[0].name).toBe(samplePattern.name);
    });

    // Test retrieving a single sewing pattern
    test('GET /api/patterns/:id returns a pattern', async () => {
        const pattern = await SewingPattern.create(samplePattern);

        const response = await request(app)
            .get(`/api/patterns/${pattern.id}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.id).toBe(pattern.id);
        expect(response.body.name).toBe(samplePattern.name);
    });

    // Test creating a sewing pattern
    test('POST /api/patterns creates a pattern', async () => {
        const response = await request(app)
            .post('/api/patterns')
            .send(samplePattern);

        expect(response.statusCode).toBe(201);
        expect(response.body.name).toBe(samplePattern.name);
        expect(response.body.id).toBeDefined();

        const pattern = await SewingPattern.findByPk(response.body.id);
        expect(pattern).not.toBeNull();
    });

    // Test updating a sewing pattern
    test('PUT /api/patterns/:id updates a pattern', async () => {
        const pattern = await SewingPattern.create(samplePattern);

        const response = await request(app)
            .put(`/api/patterns/${pattern.id}`)
            .send({
                name: 'Updated Tote Bag',
                difficulty: 'Intermediate'
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.name).toBe('Updated Tote Bag');
        expect(response.body.difficulty).toBe('Intermediate');
    });

    // Test deleting a sewing pattern
    test('DELETE /api/patterns/:id deletes a pattern', async () => {
        const pattern = await SewingPattern.create(samplePattern);

        const response = await request(app)
            .delete(`/api/patterns/${pattern.id}`);

        expect(response.statusCode).toBe(200);

        const deletedPattern = await SewingPattern.findByPk(pattern.id);
        expect(deletedPattern).toBeNull();
    });

    // Test retrieving a nonexistent sewing pattern
    test('GET /api/patterns/:id returns 404 when not found', async () => {
        const response = await request(app)
            .get('/api/patterns/999');

        expect(response.statusCode).toBe(404);
        expect(response.body.error).toBeDefined();
    });

    // Test missing required fields
    test('POST /api/patterns rejects missing required fields', async () => {
        const response = await request(app)
            .post('/api/patterns')
            .send({
                difficulty: 'Beginner'
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.error).toBe('Validation failed.');
    });

    // Test invalid difficulty
    test('POST /api/patterns rejects invalid difficulty', async () => {
        const response = await request(app)
            .post('/api/patterns')
            .send({
                ...samplePattern,
                difficulty: 'Expert'
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.error).toBe('Validation failed.');
    });

});