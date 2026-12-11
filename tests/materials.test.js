const request = require('supertest');
const app = require('../server');
const { sequelize, Material } = require('../database/setup');

// Reset the test database before each test
beforeEach(async () => {
    await sequelize.sync({ force: true });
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
        await Material.create(sampleMaterial);

        const response = await request(app)
            .get('/api/materials');

        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveLength(1);
        expect(response.body[0].name).toBe(sampleMaterial.name);
    });

    // Test retrieving a single material
    test('GET /api/materials/:id returns a material', async () => {
        const material = await Material.create(sampleMaterial);

        const response = await request(app)
            .get(`/api/materials/${material.id}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.id).toBe(material.id);
        expect(response.body.name).toBe(sampleMaterial.name);
    });

    // Test creating a material
    test('POST /api/materials creates a material', async () => {
        const response = await request(app)
            .post('/api/materials')
            .send(sampleMaterial);

        expect(response.statusCode).toBe(201);
        expect(response.body.name).toBe(sampleMaterial.name);
        expect(response.body.id).toBeDefined();

        const material = await Material.findByPk(response.body.id);
        expect(material).not.toBeNull();
    });

    // Test updating a material
    test('PUT /api/materials/:id updates a material', async () => {
        const material = await Material.create(sampleMaterial);

        const response = await request(app)
            .put(`/api/materials/${material.id}`)
            .send({
                quantity: 1.5,
                color: 'Blue'
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.quantity).toBe(1.5);
        expect(response.body.color).toBe('Blue');
    });

    // Test deleting a material
    test('DELETE /api/materials/:id deletes a material', async () => {
        const material = await Material.create(sampleMaterial);

        const response = await request(app)
            .delete(`/api/materials/${material.id}`);

        expect(response.statusCode).toBe(200);

        const deletedMaterial = await Material.findByPk(material.id);
        expect(deletedMaterial).toBeNull();
    });

    // Test retrieving a nonexistent material
    test('GET /api/materials/:id returns 404 when not found', async () => {
        const response = await request(app)
            .get('/api/materials/999');

        expect(response.statusCode).toBe(404);
        expect(response.body.error).toBeDefined();
    });

    // Test missing required fields
    test('POST /api/materials rejects missing required fields', async () => {
        const response = await request(app)
            .post('/api/materials')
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
            .send({
                ...sampleMaterial,
                quantity: 0
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.quantity).toBe(0);
    });

});