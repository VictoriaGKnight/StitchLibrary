const request = require('supertest');
const jwt = require('jsonwebtoken');
const { randomUUID } = require('crypto');
const app = require('../server');

const {
    sequelize,
    User,
    SewingPattern,
    EmbroideryDesign,
    Project,
    Material
} = require('../database/setup');

const { createTestUser } = require('./helpers/auth');

let member;
let secondMember;
let admin;

// Reset the database and create test users before each test
beforeEach(async () => {
    await sequelize.sync({ force: true });

    member = await createTestUser({
        name: 'Test Member',
        email: 'member@example.com',
        role: 'member'
    });

    secondMember = await createTestUser({
        name: 'Second Member',
        email: 'member2@example.com',
        role: 'member'
    });

    admin = await createTestUser({
        name: 'Test Administrator',
        email: 'admin@example.com',
        role: 'admin'
    });
});

// Close the database connection after all tests
afterAll(async () => {
    await sequelize.close();
});

describe('Role-Based Authorization', () => {

    test('should allow administrators to retrieve all users', async () => {
        const response = await request(app)
            .get('/api/users')
            .set('Authorization', admin.authorization);

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(3);

        const userIds = response.body.map(user => user.id);

        expect(userIds).toContain(member.user.id);
        expect(userIds).toContain(secondMember.user.id);
        expect(userIds).toContain(admin.user.id);
    });

    test('should not expose passwords when retrieving users', async () => {
        const response = await request(app)
            .get('/api/users')
            .set('Authorization', admin.authorization);

        expect(response.status).toBe(200);

        response.body.forEach(user => {
            expect(user).not.toHaveProperty('password');
            expect(user).toHaveProperty('id');
            expect(user).toHaveProperty('name');
            expect(user).toHaveProperty('email');
            expect(user).toHaveProperty('role');
        });
    });

    test('should prevent members from retrieving all users', async () => {
        const response = await request(app)
            .get('/api/users')
            .set('Authorization', member.authorization);

        expect(response.status).toBe(403);
        expect(response.body.error).toBe(
            'You do not have permission to access this resource.'
        );
    });

    test('should reject unauthenticated requests to the users endpoint', async () => {
        const response = await request(app)
            .get('/api/users');

        expect(response.status).toBe(401);
        expect(response.body.error).toBe(
            'Authentication token is required.'
        );
    });

    test('should prevent members from bypassing authorization using JWT role claims', async () => {
        const token = jwt.sign(
            {
                id: member.user.id,
                role: 'admin'
            },
            process.env.JWT_SECRET,
            {
                algorithm: 'HS256',
                expiresIn: '1h',
                jwtid: randomUUID()
            }
        );

        const response = await request(app)
            .get('/api/users')
            .set('Authorization', `Bearer ${token}`);

        expect(response.status).toBe(403);
    });

    test('should remove administrator permissions when a user is demoted', async () => {
        await admin.user.update({
            role: 'member'
        });

        const response = await request(app)
            .get('/api/users')
            .set('Authorization', admin.authorization);

        expect(response.status).toBe(403);
    });

    test('should grant administrator permissions when a user is promoted', async () => {
        await member.user.update({
            role: 'admin'
        });

        const response = await request(app)
            .get('/api/users')
            .set('Authorization', member.authorization);

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(3);
    });

    test('should reject unsupported user roles', async () => {
        await expect(
            User.create({
                name: 'Invalid Role User',
                email: 'invalid@example.com',
                password: 'test-password-hash',
                role: 'superadmin'
            })
        ).rejects.toThrow();
    });

    test.each([
        '/api/patterns',
        '/api/designs',
        '/api/projects',
        '/api/materials'
    ])('should allow members to access %s', async endpoint => {
        const response = await request(app)
            .get(endpoint)
            .set('Authorization', member.authorization);

        expect(response.status).toBe(200);
        expect(Array.isArray(response.body)).toBe(true);
    });

    test.each([
        '/api/patterns',
        '/api/designs',
        '/api/projects',
        '/api/materials'
    ])('should allow administrators to access %s', async endpoint => {
        const response = await request(app)
            .get(endpoint)
            .set('Authorization', admin.authorization);

        expect(response.status).toBe(200);
        expect(Array.isArray(response.body)).toBe(true);
    });

    test.each([
        '/api/patterns',
        '/api/designs',
        '/api/projects',
        '/api/materials'
    ])('should reject unauthenticated access to %s', async endpoint => {
        const response = await request(app)
            .get(endpoint);

        expect(response.status).toBe(401);
        expect(response.body.error).toBe(
            'Authentication token is required.'
        );
    });
});

describe('Resource Ownership and Access Restrictions', () => {

    const resources = [
        {
            endpoint: '/api/patterns',
            model: SewingPattern,
            data: {
                name: 'Test Sewing Pattern',
                category: 'Bags',
                difficulty: 'Beginner'
            }
        },
        {
            endpoint: '/api/designs',
            model: EmbroideryDesign,
            data: {
                name: 'Test Embroidery Design',
                category: 'Floral',
                fileFormat: 'PES'
            }
        },
        {
            endpoint: '/api/projects',
            model: Project,
            data: {
                name: 'Test Project',
                status: 'Planned'
            }
        },
        {
            endpoint: '/api/materials',
            model: Material,
            data: {
                name: 'Test Material',
                category: 'Fabric',
                quantity: 5,
                unit: 'Yards'
            }
        }
    ];

    describe.each(resources)('$endpoint ownership', ({
        endpoint,
        model,
        data
    }) => {

        let memberResource;
        let secondMemberResource;

        beforeEach(async () => {
            memberResource = await model.create({
                ...data,
                userId: member.user.id
            });

            secondMemberResource = await model.create({
                ...data,
                name: 'Second Member Resource',
                userId: secondMember.user.id
            });
        });

        test('should only return resources belonging to the authenticated member', async () => {
            const response = await request(app)
                .get(endpoint)
                .set('Authorization', member.authorization);

            expect(response.status).toBe(200);
            expect(response.body).toHaveLength(1);
            expect(response.body[0].id).toBe(memberResource.id);
            expect(response.body[0].userId).toBe(member.user.id);
        });

        test('should isolate resources belonging to the second member', async () => {
            const response = await request(app)
                .get(endpoint)
                .set('Authorization', secondMember.authorization);

            expect(response.status).toBe(200);
            expect(response.body).toHaveLength(1);
            expect(response.body[0].id).toBe(secondMemberResource.id);
            expect(response.body[0].userId).toBe(secondMember.user.id);
        });

        test('should allow members to retrieve their own resources', async () => {
            const response = await request(app)
                .get(`${endpoint}/${memberResource.id}`)
                .set('Authorization', member.authorization);

            expect(response.status).toBe(200);
            expect(response.body.id).toBe(memberResource.id);
        });

        test('should prevent members from retrieving another user resource', async () => {
            const response = await request(app)
                .get(`${endpoint}/${secondMemberResource.id}`)
                .set('Authorization', member.authorization);

            expect(response.status).toBe(403);
        });

        test('should prevent members from updating another user resource', async () => {
            const response = await request(app)
                .put(`${endpoint}/${secondMemberResource.id}`)
                .set('Authorization', member.authorization)
                .send({
                    name: 'Unauthorized Update'
                });

            expect(response.status).toBe(403);

            await secondMemberResource.reload();

            expect(secondMemberResource.name).toBe(
                'Second Member Resource'
            );
        });

        test('should prevent members from deleting another user resource', async () => {
            const response = await request(app)
                .delete(`${endpoint}/${secondMemberResource.id}`)
                .set('Authorization', member.authorization);

            expect(response.status).toBe(403);

            const existingResource = await model.findByPk(
                secondMemberResource.id
            );

            expect(existingResource).not.toBeNull();
        });

        test('should automatically assign ownership when creating resources', async () => {
            const response = await request(app)
                .post(endpoint)
                .set('Authorization', member.authorization)
                .send({
                    ...data,
                    name: 'New Member Resource'
                });

            expect(response.status).toBe(201);
            expect(response.body.userId).toBe(member.user.id);

            const createdResource = await model.findByPk(
                response.body.id
            );

            expect(createdResource.userId).toBe(member.user.id);
        });

        test('should prevent ownership manipulation during resource creation', async () => {
            const response = await request(app)
                .post(endpoint)
                .set('Authorization', member.authorization)
                .send({
                    ...data,
                    name: 'Ownership Manipulation Test',
                    userId: secondMember.user.id
                });

            expect(response.status).toBe(201);
            expect(response.body.userId).toBe(member.user.id);

            const createdResource = await model.findByPk(
                response.body.id
            );

            expect(createdResource.userId).toBe(member.user.id);
        });

        test('should prevent ownership manipulation during resource updates', async () => {
            const response = await request(app)
                .put(`${endpoint}/${memberResource.id}`)
                .set('Authorization', member.authorization)
                .send({
                    name: 'Updated Resource',
                    userId: secondMember.user.id
                });

            expect(response.status).toBe(200);
            expect(response.body.name).toBe('Updated Resource');
            expect(response.body.userId).toBe(member.user.id);

            await memberResource.reload();

            expect(memberResource.userId).toBe(member.user.id);
        });

        test('should allow administrators to retrieve all resources', async () => {
            const response = await request(app)
                .get(endpoint)
                .set('Authorization', admin.authorization);

            expect(response.status).toBe(200);
            expect(response.body).toHaveLength(2);

            const resourceIds = response.body.map(
                resource => resource.id
            );

            expect(resourceIds).toContain(memberResource.id);
            expect(resourceIds).toContain(secondMemberResource.id);
        });

        test('should allow administrators to retrieve another user resource', async () => {
            const response = await request(app)
                .get(`${endpoint}/${memberResource.id}`)
                .set('Authorization', admin.authorization);

            expect(response.status).toBe(200);
            expect(response.body.id).toBe(memberResource.id);
        });

        test('should allow administrators to update another user resource', async () => {
            const response = await request(app)
                .put(`${endpoint}/${memberResource.id}`)
                .set('Authorization', admin.authorization)
                .send({
                    name: 'Administrator Update'
                });

            expect(response.status).toBe(200);
            expect(response.body.name).toBe(
                'Administrator Update'
            );

            await memberResource.reload();

            expect(memberResource.name).toBe(
                'Administrator Update'
            );
            expect(memberResource.userId).toBe(member.user.id);
        });

        test('should allow administrators to delete another user resource', async () => {
            const response = await request(app)
                .delete(`${endpoint}/${memberResource.id}`)
                .set('Authorization', admin.authorization);

            expect(response.status).toBe(200);

            const deletedResource = await model.findByPk(
                memberResource.id
            );

            expect(deletedResource).toBeNull();
        });

        test('should assign administrator-created resources to the administrator', async () => {
            const response = await request(app)
                .post(endpoint)
                .set('Authorization', admin.authorization)
                .send({
                    ...data,
                    name: 'Administrator Resource',
                    userId: member.user.id
                });

            expect(response.status).toBe(201);
            expect(response.body.userId).toBe(admin.user.id);

            const createdResource = await model.findByPk(
                response.body.id
            );

            expect(createdResource.userId).toBe(admin.user.id);
        });
    });
});

describe('Project Relationship Ownership', () => {

    let memberProject;
    let memberPattern;
    let memberDesign;
    let secondMemberPattern;
    let secondMemberDesign;

    beforeEach(async () => {
        memberPattern = await SewingPattern.create({
            name: 'Member Pattern',
            category: 'Bags',
            difficulty: 'Beginner',
            userId: member.user.id
        });

        memberDesign = await EmbroideryDesign.create({
            name: 'Member Design',
            category: 'Floral',
            fileFormat: 'PES',
            userId: member.user.id
        });

        secondMemberPattern = await SewingPattern.create({
            name: 'Second Member Pattern',
            category: 'Bags',
            difficulty: 'Beginner',
            userId: secondMember.user.id
        });

        secondMemberDesign = await EmbroideryDesign.create({
            name: 'Second Member Design',
            category: 'Floral',
            fileFormat: 'PES',
            userId: secondMember.user.id
        });

        memberProject = await Project.create({
            name: 'Member Project',
            status: 'Planned',
            userId: member.user.id
        });
    });

    test('should allow members to associate their own patterns and designs', async () => {
        const response = await request(app)
            .post('/api/projects')
            .set('Authorization', member.authorization)
            .send({
                name: 'Authorized Project',
                status: 'Planned',
                sewingPatternId: memberPattern.id,
                embroideryDesignId: memberDesign.id
            });

        expect(response.status).toBe(201);
        expect(response.body.sewingPatternId).toBe(
            memberPattern.id
        );
        expect(response.body.embroideryDesignId).toBe(
            memberDesign.id
        );
    });

    test('should reject another user sewing pattern during project creation', async () => {
        const response = await request(app)
            .post('/api/projects')
            .set('Authorization', member.authorization)
            .send({
                name: 'Unauthorized Project',
                sewingPatternId: secondMemberPattern.id
            });

        expect(response.status).toBe(403);
    });

    test('should reject another user embroidery design during project creation', async () => {
        const response = await request(app)
            .post('/api/projects')
            .set('Authorization', member.authorization)
            .send({
                name: 'Unauthorized Project',
                embroideryDesignId: secondMemberDesign.id
            });

        expect(response.status).toBe(403);
    });

    test('should reject another user sewing pattern during project updates', async () => {
        const response = await request(app)
            .put(`/api/projects/${memberProject.id}`)
            .set('Authorization', member.authorization)
            .send({
                sewingPatternId: secondMemberPattern.id
            });

        expect(response.status).toBe(403);

        await memberProject.reload();

        expect(memberProject.sewingPatternId).toBeNull();
    });

    test('should reject another user embroidery design during project updates', async () => {
        const response = await request(app)
            .put(`/api/projects/${memberProject.id}`)
            .set('Authorization', member.authorization)
            .send({
                embroideryDesignId: secondMemberDesign.id
            });

        expect(response.status).toBe(403);

        await memberProject.reload();

        expect(memberProject.embroideryDesignId).toBeNull();
    });

    test('should allow administrators to associate resources belonging to the project owner', async () => {
        const response = await request(app)
            .put(`/api/projects/${memberProject.id}`)
            .set('Authorization', admin.authorization)
            .send({
                sewingPatternId: memberPattern.id,
                embroideryDesignId: memberDesign.id
            });

        expect(response.status).toBe(200);
        expect(response.body.sewingPatternId).toBe(
            memberPattern.id
        );
        expect(response.body.embroideryDesignId).toBe(
            memberDesign.id
        );
        expect(response.body.userId).toBe(member.user.id);
    });

    test('should prevent administrators from associating patterns belonging to a different owner', async () => {
        const response = await request(app)
            .put(`/api/projects/${memberProject.id}`)
            .set('Authorization', admin.authorization)
            .send({
                sewingPatternId: secondMemberPattern.id
            });

        expect(response.status).toBe(403);

        await memberProject.reload();

        expect(memberProject.sewingPatternId).toBeNull();
    });

    test('should prevent administrators from associating designs belonging to a different owner', async () => {
        const response = await request(app)
            .put(`/api/projects/${memberProject.id}`)
            .set('Authorization', admin.authorization)
            .send({
                embroideryDesignId: secondMemberDesign.id
            });

        expect(response.status).toBe(403);

        await memberProject.reload();

        expect(memberProject.embroideryDesignId).toBeNull();
    });
});