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
let secondMember;
let admin;

// Reset the database and create sample records before each test
beforeEach(async () => {
    await sequelize.sync({ force: true });

    member = await createTestUser({
        email: 'member@example.com'
    });

    secondMember = await createTestUser({
        email: 'member2@example.com'
    });

    admin = await createTestUser({
        email: 'admin@example.com',
        role: 'admin'
    });

    // Sewing patterns
    await SewingPattern.bulkCreate([
        {
            name: 'Quilted Tote Bag',
            category: 'Bags',
            difficulty: 'Beginner',
            userId: member.user.id
        },
        {
            name: 'Canvas Tote Bag',
            category: 'Bags',
            difficulty: 'Intermediate',
            userId: member.user.id
        },
        {
            name: 'Book Sleeve',
            category: 'Accessories',
            difficulty: 'Beginner',
            userId: member.user.id
        },
        {
            name: 'Floral Tote Bag',
            category: 'Bags',
            difficulty: 'Beginner',
            userId: secondMember.user.id
        }
    ]);

    // Embroidery designs
    await EmbroideryDesign.bulkCreate([
        {
            name: 'Floral Monogram',
            category: 'Monograms',
            fileFormat: 'PES',
            userId: member.user.id
        },
        {
            name: 'Floral Bouquet',
            category: 'Floral',
            fileFormat: 'DST',
            userId: member.user.id
        },
        {
            name: 'Christmas Bow',
            category: 'Holiday',
            fileFormat: 'PES',
            userId: member.user.id
        },
        {
            name: 'Floral Alphabet',
            category: 'Monograms',
            fileFormat: 'PES',
            userId: secondMember.user.id
        }
    ]);

    // Projects
    await Project.bulkCreate([
        {
            name: 'Personalized Tote Bag',
            status: 'In Progress',
            userId: member.user.id
        },
        {
            name: 'Quilted Tote Bag',
            status: 'Planned',
            userId: member.user.id
        },
        {
            name: 'Christmas Tea Towel',
            status: 'Finished',
            userId: member.user.id
        },
        {
            name: 'Floral Tote Bag',
            status: 'In Progress',
            userId: secondMember.user.id
        }
    ]);

    // Materials
    await Material.bulkCreate([
        {
            name: 'Floral Cotton Fabric',
            category: 'Fabric',
            quantity: 2.5,
            unit: 'Yards',
            userId: member.user.id
        },
        {
            name: 'Solid Cotton Fabric',
            category: 'Fabric',
            quantity: 0,
            unit: 'Yards',
            userId: member.user.id
        },
        {
            name: 'Embroidery Thread',
            category: 'Thread',
            quantity: 4,
            unit: 'Spools',
            userId: member.user.id
        },
        {
            name: 'Pink Cotton Fabric',
            category: 'Fabric',
            quantity: 3,
            unit: 'Yards',
            userId: secondMember.user.id
        }
    ]);
});

// Close the database connection after all tests
afterAll(async () => {
    await sequelize.close();
});

describe('Sewing Pattern Search and Filtering', () => {

    test('should search patterns by partial name', async () => {
        const response = await request(app)
            .get('/api/patterns')
            .query({ search: 'tote' })
            .set('Authorization', member.authorization);

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(2);

        response.body.forEach(pattern => {
            expect(pattern.name.toLowerCase()).toContain('tote');
        });
    });

    test('should perform case-insensitive pattern searches', async () => {
        const response = await request(app)
            .get('/api/patterns')
            .query({ search: 'TOTE' })
            .set('Authorization', member.authorization);

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(2);
    });

    test('should filter patterns by category', async () => {
        const response = await request(app)
            .get('/api/patterns')
            .query({ category: 'Bags' })
            .set('Authorization', member.authorization);

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(2);

        response.body.forEach(pattern => {
            expect(pattern.category).toBe('Bags');
        });
    });

    test('should filter patterns by difficulty', async () => {
        const response = await request(app)
            .get('/api/patterns')
            .query({ difficulty: 'Beginner' })
            .set('Authorization', member.authorization);

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(2);

        response.body.forEach(pattern => {
            expect(pattern.difficulty).toBe('Beginner');
        });
    });

    test('should combine pattern search and filters', async () => {
        const response = await request(app)
            .get('/api/patterns')
            .query({
                search: 'tote',
                category: 'Bags',
                difficulty: 'Beginner'
            })
            .set('Authorization', member.authorization);

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(1);
        expect(response.body[0].name).toBe('Quilted Tote Bag');
    });
});

describe('Embroidery Design Search and Filtering', () => {

    test('should search designs by partial name', async () => {
        const response = await request(app)
            .get('/api/designs')
            .query({ search: 'floral' })
            .set('Authorization', member.authorization);

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(2);

        response.body.forEach(design => {
            expect(design.name.toLowerCase()).toContain('floral');
        });
    });

    test('should filter designs by category', async () => {
        const response = await request(app)
            .get('/api/designs')
            .query({ category: 'Monograms' })
            .set('Authorization', member.authorization);

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(1);
        expect(response.body[0].category).toBe('Monograms');
    });

    test('should filter designs by file format', async () => {
        const response = await request(app)
            .get('/api/designs')
            .query({ fileFormat: 'PES' })
            .set('Authorization', member.authorization);

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(2);

        response.body.forEach(design => {
            expect(design.fileFormat).toBe('PES');
        });
    });

    test('should combine design search and filters', async () => {
        const response = await request(app)
            .get('/api/designs')
            .query({
                search: 'floral',
                category: 'Monograms',
                fileFormat: 'PES'
            })
            .set('Authorization', member.authorization);

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(1);
        expect(response.body[0].name).toBe('Floral Monogram');
    });
});

describe('Project Search and Filtering', () => {

    test('should search projects by partial name', async () => {
        const response = await request(app)
            .get('/api/projects')
            .query({ search: 'tote' })
            .set('Authorization', member.authorization);

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(2);

        response.body.forEach(project => {
            expect(project.name.toLowerCase()).toContain('tote');
        });
    });

    test('should filter projects by status', async () => {
        const response = await request(app)
            .get('/api/projects')
            .query({ status: 'In Progress' })
            .set('Authorization', member.authorization);

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(1);
        expect(response.body[0].status).toBe('In Progress');
    });

    test('should combine project search and status filtering', async () => {
        const response = await request(app)
            .get('/api/projects')
            .query({
                search: 'tote',
                status: 'Planned'
            })
            .set('Authorization', member.authorization);

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(1);
        expect(response.body[0].name).toBe('Quilted Tote Bag');
    });

    test('should retain related resources in filtered project responses', async () => {
        const response = await request(app)
            .get('/api/projects')
            .query({ search: 'tote' })
            .set('Authorization', member.authorization);

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(2);

        response.body.forEach(project => {
            expect(project).toHaveProperty('SewingPattern');
            expect(project).toHaveProperty('EmbroideryDesign');
            expect(project).toHaveProperty('Materials');
        });
    });
});

describe('Material Search and Filtering', () => {

    test('should search materials by partial name', async () => {
        const response = await request(app)
            .get('/api/materials')
            .query({ search: 'cotton' })
            .set('Authorization', member.authorization);

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(2);

        response.body.forEach(material => {
            expect(material.name.toLowerCase()).toContain('cotton');
        });
    });

    test('should filter materials by category', async () => {
        const response = await request(app)
            .get('/api/materials')
            .query({ category: 'Fabric' })
            .set('Authorization', member.authorization);

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(2);

        response.body.forEach(material => {
            expect(material.category).toBe('Fabric');
        });
    });

    test('should filter materials that are in stock', async () => {
        const response = await request(app)
            .get('/api/materials')
            .query({ stock: 'in-stock' })
            .set('Authorization', member.authorization);

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(2);

        response.body.forEach(material => {
            expect(material.quantity).toBeGreaterThan(0);
        });
    });

    test('should filter materials that are out of stock', async () => {
        const response = await request(app)
            .get('/api/materials')
            .query({ stock: 'out-of-stock' })
            .set('Authorization', member.authorization);

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(1);
        expect(response.body[0].quantity).toBe(0);
    });

    test('should combine material search and filters', async () => {
        const response = await request(app)
            .get('/api/materials')
            .query({
                search: 'cotton',
                category: 'Fabric',
                stock: 'in-stock'
            })
            .set('Authorization', member.authorization);

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(1);
        expect(response.body[0].name).toBe('Floral Cotton Fabric');
    });

    test('should reject invalid stock filter values', async () => {
        const response = await request(app)
            .get('/api/materials')
            .query({ stock: 'invalid' })
            .set('Authorization', member.authorization);

        expect(response.status).toBe(400);
        expect(response.body.error).toBe(
            'Stock must be in-stock or out-of-stock.'
        );
    });
});

describe('Search and Filter Edge Cases', () => {

    const endpoints = [
        '/api/patterns',
        '/api/designs',
        '/api/projects',
        '/api/materials'
    ];

    test.each(endpoints)(
        'should return an empty array when no records match %s',
        async endpoint => {
            const response = await request(app)
                .get(endpoint)
                .query({ search: 'nonexistent-resource' })
                .set('Authorization', member.authorization);

            expect(response.status).toBe(200);
            expect(response.body).toEqual([]);
        }
    );

    test.each(endpoints)(
        'should ignore empty search values for %s',
        async endpoint => {
            const response = await request(app)
                .get(endpoint)
                .query({ search: '   ' })
                .set('Authorization', member.authorization);

            expect(response.status).toBe(200);
            expect(response.body).toHaveLength(3);
        }
    );

    test.each(endpoints)(
        'should ignore unsupported query parameters for %s',
        async endpoint => {
            const response = await request(app)
                .get(endpoint)
                .query({ unsupportedFilter: 'invalid' })
                .set('Authorization', member.authorization);

            expect(response.status).toBe(200);
            expect(response.body).toHaveLength(3);
        }
    );
});

describe('Search and Filter Ownership Restrictions', () => {

    const searchCases = [
        ['/api/patterns', 'tote'],
        ['/api/designs', 'floral'],
        ['/api/projects', 'tote'],
        ['/api/materials', 'cotton']
    ];

    test.each(searchCases)(
        'should prevent members from searching other user resources at %s',
        async (endpoint, search) => {
            const response = await request(app)
                .get(endpoint)
                .query({ search })
                .set('Authorization', member.authorization);

            expect(response.status).toBe(200);
            expect(response.body).toHaveLength(2);

            response.body.forEach(resource => {
                expect(resource.userId).toBe(member.user.id);
            });
        }
    );

    test.each(searchCases)(
        'should allow administrators to search all resources at %s',
        async (endpoint, search) => {
            const response = await request(app)
                .get(endpoint)
                .query({ search })
                .set('Authorization', admin.authorization);

            expect(response.status).toBe(200);
            expect(response.body).toHaveLength(3);

            const ownerIds = response.body.map(
                resource => resource.userId
            );

            expect(ownerIds).toContain(member.user.id);
            expect(ownerIds).toContain(secondMember.user.id);
        }
    );

    test.each(searchCases)(
        'should prevent ownership filter manipulation at %s',
        async (endpoint, search) => {
            const response = await request(app)
                .get(endpoint)
                .query({
                    search,
                    userId: secondMember.user.id
                })
                .set('Authorization', member.authorization);

            expect(response.status).toBe(200);
            expect(response.body).toHaveLength(2);

            response.body.forEach(resource => {
                expect(resource.userId).toBe(member.user.id);
            });
        }
    );
});