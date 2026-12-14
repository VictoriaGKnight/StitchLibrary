const request = require('supertest');
const app = require('../server');
const {
    sequelize,
    SewingPattern,
    EmbroideryDesign,
    Project,
    Material
} = require('../database/setup');
const { createTestUser } = require('./helpers/auth');

let member;
let authorization;

// Reset the database before each test
beforeEach(async () => {
    await sequelize.sync({ force: true });

    member = await createTestUser();
    authorization = member.authorization;
});

// Close the database connection after all tests
afterAll(async () => {
    await sequelize.close();
});

describe('Resource ID Validation', () => {

    const endpoints = [
        '/api/patterns',
        '/api/designs',
        '/api/projects',
        '/api/materials'
    ];

    describe.each(endpoints)('%s ID validation', endpoint => {

        test.each([
            'abc',
            '0',
            '-1',
            '1.5',
            '2147483648'
        ])('should reject invalid resource ID: %s', async id => {
            const response = await request(app)
                .get(`${endpoint}/${id}`)
                .set('Authorization', authorization);

            expect(response.status).toBe(400);
            expect(response.body.error).toBe(
                'id must be a positive integer.'
            );
        });

        test('should reject invalid IDs during updates', async () => {
            const response = await request(app)
                .put(`${endpoint}/invalid`)
                .set('Authorization', authorization)
                .send({
                    name: 'Updated Resource'
                });

            expect(response.status).toBe(400);
        });

        test('should reject invalid IDs during deletion', async () => {
            const response = await request(app)
                .delete(`${endpoint}/invalid`)
                .set('Authorization', authorization);

            expect(response.status).toBe(400);
        });
    });
});

describe('Sewing Pattern Validation', () => {

    test('should reject a missing pattern name', async () => {
        const response = await request(app)
            .post('/api/patterns')
            .set('Authorization', authorization)
            .send({
                category: 'Bags',
                difficulty: 'Beginner'
            });

        expect(response.status).toBe(400);
        expect(response.body.error).toBe('Validation failed.');
        expect(await SewingPattern.count()).toBe(0);
    });

    test('should reject an empty pattern name', async () => {
        const response = await request(app)
            .post('/api/patterns')
            .set('Authorization', authorization)
            .send({
                name: '',
                category: 'Bags'
            });

        expect(response.status).toBe(400);
        expect(await SewingPattern.count()).toBe(0);
    });

    test('should reject an invalid difficulty level', async () => {
        const response = await request(app)
            .post('/api/patterns')
            .set('Authorization', authorization)
            .send({
                name: 'Test Pattern',
                category: 'Bags',
                difficulty: 'Expert'
            });

        expect(response.status).toBe(400);
        expect(await SewingPattern.count()).toBe(0);
    });

    test('should return field-specific validation details', async () => {
        const response = await request(app)
            .post('/api/patterns')
            .set('Authorization', authorization)
            .send({
                category: 'Bags'
            });

        expect(response.status).toBe(400);
        expect(Array.isArray(response.body.details)).toBe(true);

        expect(response.body.details).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    field: 'name',
                    message: expect.any(String)
                })
            ])
        );
    });
});

describe('Embroidery Design Validation', () => {

    test('should reject a missing file format', async () => {
        const response = await request(app)
            .post('/api/designs')
            .set('Authorization', authorization)
            .send({
                name: 'Test Design',
                category: 'Floral'
            });

        expect(response.status).toBe(400);
        expect(await EmbroideryDesign.count()).toBe(0);
    });

    test.each([
        0,
        -100,
        1.5
    ])('should reject invalid stitch count: %p', async stitchCount => {
        const response = await request(app)
            .post('/api/designs')
            .set('Authorization', authorization)
            .send({
                name: 'Test Design',
                category: 'Floral',
                fileFormat: 'PES',
                stitchCount
            });

        expect(response.status).toBe(400);
        expect(await EmbroideryDesign.count()).toBe(0);
    });
});

describe('Project Validation', () => {

    test('should reject an invalid project status', async () => {
        const response = await request(app)
            .post('/api/projects')
            .set('Authorization', authorization)
            .send({
                name: 'Test Project',
                status: 'Invalid Status'
            });

        expect(response.status).toBe(400);
        expect(await Project.count()).toBe(0);
    });

    test.each([
        ['sewingPatternId', 0],
        ['sewingPatternId', -1],
        ['sewingPatternId', 1.5],
        ['sewingPatternId', '1'],
        ['embroideryDesignId', 0],
        ['embroideryDesignId', -1],
        ['embroideryDesignId', 1.5],
        ['embroideryDesignId', '1']
    ])('should reject invalid %s value: %p', async (field, value) => {
        const response = await request(app)
            .post('/api/projects')
            .set('Authorization', authorization)
            .send({
                name: 'Test Project',
                [field]: value
            });

        expect(response.status).toBe(400);
        expect(await Project.count()).toBe(0);
    });

    test('should reject a nonexistent embroidery design', async () => {
        const response = await request(app)
            .post('/api/projects')
            .set('Authorization', authorization)
            .send({
                name: 'Test Project',
                embroideryDesignId: 999999
            });

        expect(response.status).toBe(400);
        expect(response.body.error).toBe(
            'The referenced embroidery design does not exist.'
        );
    });

    test('should allow null optional relationships', async () => {
        const response = await request(app)
            .post('/api/projects')
            .set('Authorization', authorization)
            .send({
                name: 'Test Project',
                sewingPatternId: null,
                embroideryDesignId: null
            });

        expect(response.status).toBe(201);
        expect(response.body.sewingPatternId).toBeNull();
        expect(response.body.embroideryDesignId).toBeNull();
    });
});

describe('Material Validation', () => {

    test('should reject negative inventory quantities', async () => {
        const response = await request(app)
            .post('/api/materials')
            .set('Authorization', authorization)
            .send({
                name: 'Test Fabric',
                category: 'Fabric',
                quantity: -5,
                unit: 'Yards'
            });

        expect(response.status).toBe(400);
        expect(await Material.count()).toBe(0);
    });

    test('should reject nonnumeric inventory quantities', async () => {
        const response = await request(app)
            .post('/api/materials')
            .set('Authorization', authorization)
            .send({
                name: 'Test Fabric',
                category: 'Fabric',
                quantity: 'invalid',
                unit: 'Yards'
            });

        expect(response.status).toBe(400);
        expect(await Material.count()).toBe(0);
    });

    test('should reject a missing material unit', async () => {
        const response = await request(app)
            .post('/api/materials')
            .set('Authorization', authorization)
            .send({
                name: 'Test Fabric',
                category: 'Fabric',
                quantity: 5
            });

        expect(response.status).toBe(400);
        expect(await Material.count()).toBe(0);
    });

    test('should allow zero inventory quantities', async () => {
        const response = await request(app)
            .post('/api/materials')
            .set('Authorization', authorization)
            .send({
                name: 'Test Fabric',
                category: 'Fabric',
                quantity: 0,
                unit: 'Yards'
            });

        expect(response.status).toBe(201);
        expect(response.body.quantity).toBe(0);
    });
});

describe('Project Material ID Validation', () => {

    test('should reject an invalid project ID', async () => {
        const response = await request(app)
            .get('/api/projects/invalid/materials')
            .set('Authorization', authorization);

        expect(response.status).toBe(400);
    });

    test('should reject an invalid material ID during updates', async () => {
        const project = await Project.create({
            name: 'Test Project',
            userId: member.user.id
        });

        const response = await request(app)
            .put(`/api/projects/${project.id}/materials/invalid`)
            .set('Authorization', authorization)
            .send({
                quantityUsed: 2
            });

        expect(response.status).toBe(400);
        expect(response.body.error).toBe(
            'materialId must be a positive integer.'
        );
    });

    test('should reject an invalid material ID during deletion', async () => {
        const project = await Project.create({
            name: 'Test Project',
            userId: member.user.id
        });

        const response = await request(app)
            .delete(`/api/projects/${project.id}/materials/0`)
            .set('Authorization', authorization);

        expect(response.status).toBe(400);
    });
});

describe('Database Ownership Constraints', () => {

    const resources = [
        {
            name: 'SewingPattern',
            model: SewingPattern,
            data: {
                name: 'Test Pattern',
                category: 'Bags'
            }
        },
        {
            name: 'EmbroideryDesign',
            model: EmbroideryDesign,
            data: {
                name: 'Test Design',
                category: 'Floral',
                fileFormat: 'PES'
            }
        },
        {
            name: 'Project',
            model: Project,
            data: {
                name: 'Test Project'
            }
        },
        {
            name: 'Material',
            model: Material,
            data: {
                name: 'Test Material',
                category: 'Fabric',
                quantity: 5,
                unit: 'Yards'
            }
        }
    ];

    test.each(resources)(
        'should require an owner for $name',
        async ({ model, data }) => {
            await expect(
                model.create(data)
            ).rejects.toThrow();
        }
    );

    test.each(resources)(
        'should reject nonexistent owners for $name',
        async ({ model, data }) => {
            await expect(
                model.create({
                    ...data,
                    userId: 999999
                })
            ).rejects.toThrow();
        }
    );

    test('should remove owned resources when a user is deleted', async () => {
        for (const { model, data } of resources) {
            await model.create({
                ...data,
                userId: member.user.id
            });
        }

        await member.user.destroy();

        for (const { model } of resources) {
            expect(await model.count()).toBe(0);
        }
    });
});