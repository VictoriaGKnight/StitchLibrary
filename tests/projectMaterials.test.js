const request = require('supertest');
const app = require('../server');
const {
    sequelize,
    Project,
    Material,
    ProjectMaterial
} = require('../database/setup');
const { createTestUser } = require('./helpers/auth');

let member;
let secondMember;
let admin;
let project;
let material;
let secondMaterial;
let otherUserMaterial;
let endpoint;

// Reset the database and create test records before each test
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

    project = await Project.create({
        name: 'Test Tote Bag',
        status: 'In Progress',
        userId: member.user.id
    });

    material = await Material.create({
        name: 'Cotton Fabric',
        category: 'Fabric',
        quantity: 5,
        unit: 'Yards',
        userId: member.user.id
    });

    secondMaterial = await Material.create({
        name: 'Embroidery Thread',
        category: 'Thread',
        quantity: 3,
        unit: 'Spools',
        userId: member.user.id
    });

    otherUserMaterial = await Material.create({
        name: 'Other User Fabric',
        category: 'Fabric',
        quantity: 4,
        unit: 'Yards',
        userId: secondMember.user.id
    });

    endpoint = `/api/projects/${project.id}/materials`;
});

// Close the database connection after all tests
afterAll(async () => {
    await sequelize.close();
});

// Helper function for creating an existing assignment
async function createAssignment(quantityUsed = 1.5) {
    return ProjectMaterial.create({
        projectId: project.id,
        materialId: material.id,
        quantityUsed
    });
}

describe('GET Project Materials', () => {

    test('should return an empty array for a project without materials', async () => {
        const response = await request(app)
            .get(endpoint)
            .set('Authorization', member.authorization);

        expect(response.status).toBe(200);
        expect(response.body).toEqual([]);
    });

    test('should retrieve assigned materials and quantities', async () => {
        await createAssignment();

        const response = await request(app)
            .get(endpoint)
            .set('Authorization', member.authorization);

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(1);
        expect(response.body[0].id).toBe(material.id);
        expect(response.body[0].ProjectMaterial.quantityUsed)
            .toBe(1.5);
    });

    test('should retrieve multiple materials assigned to a project', async () => {
        await createAssignment();

        await ProjectMaterial.create({
            projectId: project.id,
            materialId: secondMaterial.id,
            quantityUsed: 2
        });

        const response = await request(app)
            .get(endpoint)
            .set('Authorization', member.authorization);

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(2);

        const materialIds = response.body.map(item => item.id);

        expect(materialIds).toContain(material.id);
        expect(materialIds).toContain(secondMaterial.id);
    });

    test('should return 404 for a nonexistent project', async () => {
        const response = await request(app)
            .get('/api/projects/999999/materials')
            .set('Authorization', member.authorization);

        expect(response.status).toBe(404);
        expect(response.body.error).toBe('Project not found.');
    });
});

describe('POST Assign Material to Project', () => {

    test('should successfully assign a material to a project', async () => {
        const response = await request(app)
            .post(endpoint)
            .set('Authorization', member.authorization)
            .send({
                materialId: material.id,
                quantityUsed: 1.5
            });

        expect(response.status).toBe(201);
        expect(response.body.projectId).toBe(project.id);
        expect(response.body.materialId).toBe(material.id);
        expect(response.body.quantityUsed).toBe(1.5);

        const assignment = await ProjectMaterial.findOne({
            where: {
                projectId: project.id,
                materialId: material.id
            }
        });

        expect(assignment).not.toBeNull();
        expect(assignment.quantityUsed).toBe(1.5);
    });

    test('should prevent duplicate material assignments', async () => {
        await createAssignment();

        const response = await request(app)
            .post(endpoint)
            .set('Authorization', member.authorization)
            .send({
                materialId: material.id,
                quantityUsed: 2
            });

        expect(response.status).toBe(409);
        expect(response.body.error).toBe(
            'This material is already assigned to the project.'
        );

        expect(await ProjectMaterial.count()).toBe(1);
    });

    test('should reject nonexistent materials', async () => {
        const response = await request(app)
            .post(endpoint)
            .set('Authorization', member.authorization)
            .send({
                materialId: 999999,
                quantityUsed: 1
            });

        expect(response.status).toBe(404);
        expect(response.body.error).toBe('Material not found.');
    });

    test.each([
        undefined,
        null,
        0,
        -1,
        1.5,
        'invalid',
        '1'
    ])('should reject invalid material ID: %p', async materialId => {
        const response = await request(app)
            .post(endpoint)
            .set('Authorization', member.authorization)
            .send({
                materialId,
                quantityUsed: 1
            });

        expect(response.status).toBe(400);
        expect(await ProjectMaterial.count()).toBe(0);
    });

    test.each([
        undefined,
        null,
        0,
        -1,
        'invalid',
        '1.5',
        0.0000001
    ])('should reject invalid quantity: %p', async quantityUsed => {
        const response = await request(app)
            .post(endpoint)
            .set('Authorization', member.authorization)
            .send({
                materialId: material.id,
                quantityUsed
            });

        expect(response.status).toBe(400);
        expect(await ProjectMaterial.count()).toBe(0);
    });

    test('should allow fractional material quantities', async () => {
        const response = await request(app)
            .post(endpoint)
            .set('Authorization', member.authorization)
            .send({
                materialId: material.id,
                quantityUsed: 0.25
            });

        expect(response.status).toBe(201);
        expect(response.body.quantityUsed).toBe(0.25);
    });

    test('should not automatically deduct inventory quantities', async () => {
        const response = await request(app)
            .post(endpoint)
            .set('Authorization', member.authorization)
            .send({
                materialId: material.id,
                quantityUsed: 2
            });

        expect(response.status).toBe(201);

        await material.reload();

        expect(material.quantity).toBe(5);
    });
});

describe('PUT Update Project Material Quantity', () => {

    test('should successfully update the assigned quantity', async () => {
        await createAssignment();

        const response = await request(app)
            .put(`${endpoint}/${material.id}`)
            .set('Authorization', member.authorization)
            .send({
                quantityUsed: 2.5
            });

        expect(response.status).toBe(200);
        expect(response.body.quantityUsed).toBe(2.5);

        const assignment = await ProjectMaterial.findOne({
            where: {
                projectId: project.id,
                materialId: material.id
            }
        });

        expect(assignment.quantityUsed).toBe(2.5);
    });

    test('should return 404 when the assignment does not exist', async () => {
        const response = await request(app)
            .put(`${endpoint}/${material.id}`)
            .set('Authorization', member.authorization)
            .send({
                quantityUsed: 2
            });

        expect(response.status).toBe(404);
        expect(response.body.error).toBe(
            'Material assignment not found.'
        );
    });

    test.each([
        undefined,
        null,
        0,
        -1,
        'invalid',
        '2',
        0.0000001
    ])('should reject invalid updated quantity: %p', async quantityUsed => {
        const assignment = await createAssignment();

        const response = await request(app)
            .put(`${endpoint}/${material.id}`)
            .set('Authorization', member.authorization)
            .send({
                quantityUsed
            });

        expect(response.status).toBe(400);

        await assignment.reload();

        expect(assignment.quantityUsed).toBe(1.5);
    });

    test('should not modify inventory when updating assigned quantities', async () => {
        await createAssignment();

        const response = await request(app)
            .put(`${endpoint}/${material.id}`)
            .set('Authorization', member.authorization)
            .send({
                quantityUsed: 3
            });

        expect(response.status).toBe(200);

        await material.reload();

        expect(material.quantity).toBe(5);
    });
});

describe('DELETE Remove Material from Project', () => {

    test('should successfully remove a material assignment', async () => {
        await createAssignment();

        const response = await request(app)
            .delete(`${endpoint}/${material.id}`)
            .set('Authorization', member.authorization);

        expect(response.status).toBe(200);
        expect(response.body.message).toBe(
            'Material removed from project successfully.'
        );

        expect(await ProjectMaterial.count()).toBe(0);
    });

    test('should preserve the original project and material', async () => {
        await createAssignment();

        const response = await request(app)
            .delete(`${endpoint}/${material.id}`)
            .set('Authorization', member.authorization);

        expect(response.status).toBe(200);

        const existingProject = await Project.findByPk(project.id);
        const existingMaterial = await Material.findByPk(material.id);

        expect(existingProject).not.toBeNull();
        expect(existingMaterial).not.toBeNull();
        expect(existingMaterial.quantity).toBe(5);
    });

    test('should return 404 when removing a nonexistent assignment', async () => {
        const response = await request(app)
            .delete(`${endpoint}/${material.id}`)
            .set('Authorization', member.authorization);

        expect(response.status).toBe(404);
        expect(response.body.error).toBe(
            'Material assignment not found.'
        );
    });
});

describe('Project Material Ownership and Authorization', () => {

    test('should prevent members from assigning another user material', async () => {
        const response = await request(app)
            .post(endpoint)
            .set('Authorization', member.authorization)
            .send({
                materialId: otherUserMaterial.id,
                quantityUsed: 1
            });

        expect(response.status).toBe(403);
        expect(await ProjectMaterial.count()).toBe(0);
    });

    test('should allow administrators to assign materials belonging to the project owner', async () => {
        const response = await request(app)
            .post(endpoint)
            .set('Authorization', admin.authorization)
            .send({
                materialId: material.id,
                quantityUsed: 1
            });

        expect(response.status).toBe(201);
    });

    test('should prevent administrators from assigning materials belonging to a different owner', async () => {
        const response = await request(app)
            .post(endpoint)
            .set('Authorization', admin.authorization)
            .send({
                materialId: otherUserMaterial.id,
                quantityUsed: 1
            });

        expect(response.status).toBe(403);
        expect(await ProjectMaterial.count()).toBe(0);
    });

    test.each([
        'get',
        'post',
        'put',
        'delete'
    ])('should reject another member using %s', async method => {
        await createAssignment();

        const path = ['put', 'delete'].includes(method)
            ? `${endpoint}/${material.id}`
            : endpoint;

        let apiRequest = request(app)[method](path)
            .set('Authorization', secondMember.authorization);

        if (['post', 'put'].includes(method)) {
            apiRequest = apiRequest.send({
                materialId: otherUserMaterial.id,
                quantityUsed: 2
            });
        }

        const response = await apiRequest;

        expect(response.status).toBe(403);

        const assignment = await ProjectMaterial.findOne({
            where: {
                projectId: project.id,
                materialId: material.id
            }
        });

        expect(assignment).not.toBeNull();
        expect(assignment.quantityUsed).toBe(1.5);
        expect(await ProjectMaterial.count()).toBe(1);
    });

    test.each([
        'get',
        'post',
        'put',
        'delete'
    ])('should reject unauthenticated requests using %s', async method => {
        const path = ['put', 'delete'].includes(method)
            ? `${endpoint}/${material.id}`
            : endpoint;

        const response = await request(app)[method](path);

        expect(response.status).toBe(401);
    });

    test('should allow administrators to retrieve another user project materials', async () => {
        await createAssignment();

        const response = await request(app)
            .get(endpoint)
            .set('Authorization', admin.authorization);

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(1);
    });

    test('should allow administrators to update another user material assignment', async () => {
        await createAssignment();

        const response = await request(app)
            .put(`${endpoint}/${material.id}`)
            .set('Authorization', admin.authorization)
            .send({
                quantityUsed: 3
            });

        expect(response.status).toBe(200);
        expect(response.body.quantityUsed).toBe(3);
    });

    test('should allow administrators to remove another user material assignment', async () => {
        await createAssignment();

        const response = await request(app)
            .delete(`${endpoint}/${material.id}`)
            .set('Authorization', admin.authorization);

        expect(response.status).toBe(200);
        expect(await ProjectMaterial.count()).toBe(0);
    });
});