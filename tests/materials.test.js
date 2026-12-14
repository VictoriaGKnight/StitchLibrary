const request = require('supertest');
const app = require('../server');
const { sequelize, Material } = require('../database/setup');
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

// Sample material
const sampleMaterial = {
    name: 'Test Cotton Fabric',
    category: 'Fabric',
    quantity: 2.5,
    unit: 'Yards',
    color: 'Pink',
    notes: 'Test material'
};

describe('Material API', () => {

    // Test retrieving all materials
    test('GET /api/materials returns all materials', async () => {
        await Material.create({
            ...sampleMaterial,
            userId: user.id
        });

        const response = await request(app)
            .get('/api/materials')
            .set('Authorization', authorization);

        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveLength(1);
        expect(response.body[0].name).toBe(sampleMaterial.name);
        expect(response.body[0].userId).toBe(user.id);
    });

    // Test retrieving a single material
    test('GET /api/materials/:id returns a material', async () => {
        const material = await Material.create({
            ...sampleMaterial,
            userId: user.id
        });

        const response = await request(app)
            .get(`/api/materials/${material.id}`)
            .set('Authorization', authorization);

        expect(response.statusCode).toBe(200);
        expect(response.body.id).toBe(material.id);
        expect(response.body.name).toBe(sampleMaterial.name);
        expect(response.body.userId).toBe(user.id);
    });

    // Test creating a material
    test('POST /api/materials creates a material', async () => {
        const response = await request(app)
            .post('/api/materials')
            .set('Authorization', authorization)
            .send(sampleMaterial);

        expect(response.statusCode).toBe(201);
        expect(response.body.name).toBe(sampleMaterial.name);
        expect(response.body.id).toBeDefined();
        expect(response.body.userId).toBe(user.id);

        const material = await Material.findByPk(response.body.id);
        expect(material).not.toBeNull();
        expect(material.userId).toBe(user.id);
    });

    // Test updating a material
    test('PUT /api/materials/:id updates a material', async () => {
        const material = await Material.create({
            ...sampleMaterial,
            userId: user.id
        });

        const response = await request(app)
            .put(`/api/materials/${material.id}`)
            .set('Authorization', authorization)
            .send({
                quantity: 1.5,
                color: 'Blue'
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.quantity).toBe(1.5);
        expect(response.body.color).toBe('Blue');
        expect(response.body.userId).toBe(user.id);
    });

    // Test deleting a material
    test('DELETE /api/materials/:id deletes a material', async () => {
        const material = await Material.create({
            ...sampleMaterial,
            userId: user.id
        });

        const response = await request(app)
            .delete(`/api/materials/${material.id}`)
            .set('Authorization', authorization);

        expect(response.statusCode).toBe(200);

        const deletedMaterial = await Material.findByPk(material.id);
        expect(deletedMaterial).toBeNull();
    });

    // Test retrieving a nonexistent material
    test('GET /api/materials/:id returns 404 when not found', async () => {
        const response = await request(app)
            .get('/api/materials/999')
            .set('Authorization', authorization);

        expect(response.statusCode).toBe(404);
        expect(response.body.error).toBeDefined();
    });

    // Test missing required fields
    test('POST /api/materials rejects missing required fields', async () => {
        const response = await request(app)
            .post('/api/materials')
            .set('Authorization', authorization)
            .send({
                quantity: 5
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.error).toBe('Validation failed.');
    });

    // Test negative material quantity
    test('POST /api/materials rejects negative quantity', async () => {
        const response = await request(app)
            .post('/api/materials')
            .set('Authorization', authorization)
            .send({
                ...sampleMaterial,
                quantity: -5
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.error).toBe('Validation failed.');
    });

    // Test materials that are out of stock
    test('POST /api/materials accepts zero quantity', async () => {
        const response = await request(app)
            .post('/api/materials')
            .set('Authorization', authorization)
            .send({
                ...sampleMaterial,
                quantity: 0
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.quantity).toBe(0);
        expect(response.body.userId).toBe(user.id);
    });

});