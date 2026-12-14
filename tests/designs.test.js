const request = require('supertest');
const app = require('../server');
const { sequelize, EmbroideryDesign } = require('../database/setup');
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

// Sample embroidery design
const sampleDesign = {
    name: 'Test Floral Monogram',
    category: 'Monograms',
    dimensions: '5x7',
    stitchCount: 8500,
    fileFormat: 'PES',
    fileLocation: 'designs/floral-monogram.pes'
};

describe('Embroidery Design API', () => {

    // Test retrieving all embroidery designs
    test('GET /api/designs returns all designs', async () => {
        await EmbroideryDesign.create({
            ...sampleDesign,
            userId: user.id
        });

        const response = await request(app)
            .get('/api/designs')
            .set('Authorization', authorization);

        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveLength(1);
        expect(response.body[0].name).toBe(sampleDesign.name);
        expect(response.body[0].userId).toBe(user.id);
    });

    // Test retrieving a single embroidery design
    test('GET /api/designs/:id returns a design', async () => {
        const design = await EmbroideryDesign.create({
            ...sampleDesign,
            userId: user.id
        });

        const response = await request(app)
            .get(`/api/designs/${design.id}`)
            .set('Authorization', authorization);

        expect(response.statusCode).toBe(200);
        expect(response.body.id).toBe(design.id);
        expect(response.body.name).toBe(sampleDesign.name);
        expect(response.body.userId).toBe(user.id);
    });

    // Test creating an embroidery design
    test('POST /api/designs creates a design', async () => {
        const response = await request(app)
            .post('/api/designs')
            .set('Authorization', authorization)
            .send(sampleDesign);

        expect(response.statusCode).toBe(201);
        expect(response.body.name).toBe(sampleDesign.name);
        expect(response.body.id).toBeDefined();
        expect(response.body.userId).toBe(user.id);

        const design = await EmbroideryDesign.findByPk(response.body.id);
        expect(design).not.toBeNull();
        expect(design.userId).toBe(user.id);
    });

    // Test updating an embroidery design
    test('PUT /api/designs/:id updates a design', async () => {
        const design = await EmbroideryDesign.create({
            ...sampleDesign,
            userId: user.id
        });

        const response = await request(app)
            .put(`/api/designs/${design.id}`)
            .set('Authorization', authorization)
            .send({
                name: 'Updated Floral Monogram',
                stitchCount: 9000
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.name).toBe('Updated Floral Monogram');
        expect(response.body.stitchCount).toBe(9000);
        expect(response.body.userId).toBe(user.id);
    });

    // Test deleting an embroidery design
    test('DELETE /api/designs/:id deletes a design', async () => {
        const design = await EmbroideryDesign.create({
            ...sampleDesign,
            userId: user.id
        });

        const response = await request(app)
            .delete(`/api/designs/${design.id}`)
            .set('Authorization', authorization);

        expect(response.statusCode).toBe(200);

        const deletedDesign = await EmbroideryDesign.findByPk(design.id);
        expect(deletedDesign).toBeNull();
    });

    // Test retrieving a nonexistent embroidery design
    test('GET /api/designs/:id returns 404 when not found', async () => {
        const response = await request(app)
            .get('/api/designs/999')
            .set('Authorization', authorization);

        expect(response.statusCode).toBe(404);
        expect(response.body.error).toBeDefined();
    });

    // Test missing required fields
    test('POST /api/designs rejects missing required fields', async () => {
        const response = await request(app)
            .post('/api/designs')
            .set('Authorization', authorization)
            .send({
                dimensions: '5x7'
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.error).toBe('Validation failed.');
    });

    // Test invalid stitch count
    test('POST /api/designs rejects invalid stitch count', async () => {
        const response = await request(app)
            .post('/api/designs')
            .set('Authorization', authorization)
            .send({
                ...sampleDesign,
                stitchCount: -100
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.error).toBe('Validation failed.');
    });

});