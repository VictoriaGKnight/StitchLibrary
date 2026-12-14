const request = require('supertest');
const app = require('../server');
const { sequelize, SewingPattern } = require('../database/setup');
const { createTestUser } = require('./helpers/auth');

let user;
let authorization;

// Reset the test database and create an authenticated user before each test
beforeEach(async () => {
    await sequelize.sync({ force: true });

    const testUser = await createTestUser();

    user = testUser.user;
    authorization = testUser.authorization;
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
        await SewingPattern.create({
            ...samplePattern,
            userId: user.id
        });

        const response = await request(app)
            .get('/api/patterns')
            .set('Authorization', authorization);

        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveLength(1);
        expect(response.body[0].name).toBe(samplePattern.name);
        expect(response.body[0].userId).toBe(user.id);
    });

    // Test retrieving a single sewing pattern
    test('GET /api/patterns/:id returns a pattern', async () => {
        const pattern = await SewingPattern.create({
            ...samplePattern,
            userId: user.id
        });

        const response = await request(app)
            .get(`/api/patterns/${pattern.id}`)
            .set('Authorization', authorization);

        expect(response.statusCode).toBe(200);
        expect(response.body.id).toBe(pattern.id);
        expect(response.body.name).toBe(samplePattern.name);
        expect(response.body.userId).toBe(user.id);
    });

    // Test creating a sewing pattern
    test('POST /api/patterns creates a pattern', async () => {
        const response = await request(app)
            .post('/api/patterns')
            .set('Authorization', authorization)
            .send(samplePattern);

        expect(response.statusCode).toBe(201);
        expect(response.body.name).toBe(samplePattern.name);
        expect(response.body.id).toBeDefined();
        expect(response.body.userId).toBe(user.id);

        const pattern = await SewingPattern.findByPk(response.body.id);
        expect(pattern).not.toBeNull();
        expect(pattern.userId).toBe(user.id);
    });

    // Test updating a sewing pattern
    test('PUT /api/patterns/:id updates a pattern', async () => {
        const pattern = await SewingPattern.create({
            ...samplePattern,
            userId: user.id
        });

        const response = await request(app)
            .put(`/api/patterns/${pattern.id}`)
            .set('Authorization', authorization)
            .send({
                name: 'Updated Tote Bag',
                difficulty: 'Intermediate'
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.name).toBe('Updated Tote Bag');
        expect(response.body.difficulty).toBe('Intermediate');
        expect(response.body.userId).toBe(user.id);
    });

    // Test deleting a sewing pattern
    test('DELETE /api/patterns/:id deletes a pattern', async () => {
        const pattern = await SewingPattern.create({
            ...samplePattern,
            userId: user.id
        });

        const response = await request(app)
            .delete(`/api/patterns/${pattern.id}`)
            .set('Authorization', authorization);

        expect(response.statusCode).toBe(200);

        const deletedPattern = await SewingPattern.findByPk(pattern.id);
        expect(deletedPattern).toBeNull();
    });

    // Test retrieving a nonexistent sewing pattern
    test('GET /api/patterns/:id returns 404 when not found', async () => {
        const response = await request(app)
            .get('/api/patterns/999')
            .set('Authorization', authorization);

        expect(response.statusCode).toBe(404);
        expect(response.body.error).toBeDefined();
    });

    // Test missing required fields
    test('POST /api/patterns rejects missing required fields', async () => {
        const response = await request(app)
            .post('/api/patterns')
            .set('Authorization', authorization)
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
            .set('Authorization', authorization)
            .send({
                ...samplePattern,
                difficulty: 'Expert'
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.error).toBe('Validation failed.');
    });

});