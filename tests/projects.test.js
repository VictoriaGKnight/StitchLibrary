const request = require('supertest');
const app = require('../server');
const {
    sequelize,
    Project,
    SewingPattern,
    EmbroideryDesign,
    Material,
    ProjectMaterial,
} = require('../database/setup');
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

// Sample project
const sampleProject = {
    name: 'Test Tote Bag Project',
    description: 'Create a personalized tote bag',
    status: 'Planned'
};

describe('Project API', () => {

    // Test retrieving all projects
    test('GET /api/projects returns all projects', async () => {
        await Project.create({
            ...sampleProject,
            userId: user.id
        });

        const response = await request(app)
            .get('/api/projects')
            .set('Authorization', authorization);

        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveLength(1);
        expect(response.body[0].name).toBe(sampleProject.name);
        expect(response.body[0].userId).toBe(user.id);
    });

    // Test retrieving a single project
    test('GET /api/projects/:id returns a project', async () => {
        const project = await Project.create({
            ...sampleProject,
            userId: user.id
        });

        const response = await request(app)
            .get(`/api/projects/${project.id}`)
            .set('Authorization', authorization);

        expect(response.statusCode).toBe(200);
        expect(response.body.id).toBe(project.id);
        expect(response.body.name).toBe(sampleProject.name);
        expect(response.body.userId).toBe(user.id);
    });

    // Test creating a project
    test('POST /api/projects creates a project', async () => {
        const response = await request(app)
            .post('/api/projects')
            .set('Authorization', authorization)
            .send(sampleProject);

        expect(response.statusCode).toBe(201);
        expect(response.body.name).toBe(sampleProject.name);
        expect(response.body.id).toBeDefined();
        expect(response.body.userId).toBe(user.id);

        const project = await Project.findByPk(response.body.id);
        expect(project).not.toBeNull();
        expect(project.userId).toBe(user.id);
    });

    // Test updating a project
    test('PUT /api/projects/:id updates a project', async () => {
        const project = await Project.create({
            ...sampleProject,
            userId: user.id
        });

        const response = await request(app)
            .put(`/api/projects/${project.id}`)
            .set('Authorization', authorization)
            .send({
                name: 'Updated Tote Bag Project',
                status: 'In Progress'
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.name).toBe('Updated Tote Bag Project');
        expect(response.body.status).toBe('In Progress');
        expect(response.body.userId).toBe(user.id);
    });

    // Test deleting a project
    test('DELETE /api/projects/:id deletes a project', async () => {
        const project = await Project.create({
            ...sampleProject,
            userId: user.id
        });

        const response = await request(app)
            .delete(`/api/projects/${project.id}`)
            .set('Authorization', authorization);

        expect(response.statusCode).toBe(200);

        const deletedProject = await Project.findByPk(project.id);
        expect(deletedProject).toBeNull();
    });

    // Test retrieving a nonexistent project
    test('GET /api/projects/:id returns 404 when not found', async () => {
        const response = await request(app)
            .get('/api/projects/999')
            .set('Authorization', authorization);

        expect(response.statusCode).toBe(404);
        expect(response.body.error).toBeDefined();
    });

    // Test missing required fields
    test('POST /api/projects rejects missing required fields', async () => {
        const response = await request(app)
            .post('/api/projects')
            .set('Authorization', authorization)
            .send({
                status: 'Planned'
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.error).toBe('Validation failed.');
    });

    // Test invalid project status
    test('POST /api/projects rejects invalid status', async () => {
        const response = await request(app)
            .post('/api/projects')
            .set('Authorization', authorization)
            .send({
                ...sampleProject,
                status: 'Unknown'
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.error).toBe('Validation failed.');
    });

    // Test valid database relationships
    test('POST /api/projects creates a project with related resources', async () => {
        const pattern = await SewingPattern.create({
            name: 'Test Tote Bag Pattern',
            category: 'Bags',
            difficulty: 'Beginner',
            userId: user.id
        });

        const design = await EmbroideryDesign.create({
            name: 'Test Floral Design',
            category: 'Floral',
            fileFormat: 'PES',
            userId: user.id
        });

        const response = await request(app)
            .post('/api/projects')
            .set('Authorization', authorization)
            .send({
                ...sampleProject,
                sewingPatternId: pattern.id,
                embroideryDesignId: design.id
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.userId).toBe(user.id);
        expect(response.body.sewingPatternId).toBe(pattern.id);
        expect(response.body.embroideryDesignId).toBe(design.id);
        expect(response.body.SewingPattern.name).toBe(pattern.name);
        expect(response.body.EmbroideryDesign.name).toBe(design.name);
        expect(response.body.SewingPattern.userId).toBe(user.id);
        expect(response.body.EmbroideryDesign.userId).toBe(user.id);
    });

    // Test invalid foreign key references
    test('POST /api/projects rejects invalid foreign keys', async () => {
        const response = await request(app)
            .post('/api/projects')
            .set('Authorization', authorization)
            .send({
                ...sampleProject,
                sewingPatternId: 999
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.error).toBe(
            'The referenced sewing pattern does not exist.'
        );
    });

    // Test preserving projects when a related pattern is deleted
    test('Deleting a sewing pattern preserves related projects', async () => {
        const pattern = await SewingPattern.create({
            name: 'Test Pattern',
            category: 'Bags',
            difficulty: 'Beginner',
            userId: user.id
        });

        const project = await Project.create({
            ...sampleProject,
            sewingPatternId: pattern.id,
            userId: user.id
        });

        await pattern.destroy();

        const updatedProject = await Project.findByPk(project.id);

        expect(updatedProject).not.toBeNull();
        expect(updatedProject.sewingPatternId).toBeNull();
        expect(updatedProject.userId).toBe(user.id);
    });

    test('should preserve project when associated embroidery design is deleted', async () => {
        const design = await EmbroideryDesign.create({
            name: 'Floral Monogram',
            category: 'Monograms',
            fileFormat: 'PES',
            userId: user.id
        });

        const project = await Project.create({
            name: 'Test Embroidery Project',
            status: 'Planned',
            embroideryDesignId: design.id,
            userId: user.id
        });

        // Delete the associated embroidery design
        const deleteResponse = await request(app)
            .delete(`/api/designs/${design.id}`)
            .set('Authorization', authorization);

        expect(deleteResponse.statusCode).toBe(200);

        // Verify that the project still exists
        const response = await request(app)
            .get(`/api/projects/${project.id}`)
            .set('Authorization', authorization);

        expect(response.statusCode).toBe(200);
        expect(response.body.id).toBe(project.id);
        expect(response.body.name).toBe('Test Embroidery Project');
        expect(response.body.embroideryDesignId).toBeNull();
        expect(response.body.EmbroideryDesign).toBeNull();
        expect(response.body.userId).toBe(user.id);
    });

    test('should associate multiple materials with a project', async () => {
        const project = await Project.create({
            name: 'Quilted Tote Bag',
            userId: user.id
        });

        const fabric = await Material.create({
            name: 'Cotton Fabric',
            category: 'Fabric',
            quantity: 5,
            unit: 'Yards',
            userId: user.id
        });

        const fleece = await Material.create({
            name: 'Fusible Fleece',
            category: 'Interfacing',
            quantity: 3,
            unit: 'Yards',
            userId: user.id
        });

        await project.addMaterial(fabric, {
            through: { quantityUsed: 0.75 }
        });

        await project.addMaterial(fleece, {
            through: { quantityUsed: 0.5 }
        });

        const response = await request(app)
            .get(`/api/projects/${project.id}`)
            .set('Authorization', authorization);

        expect(response.statusCode).toBe(200);
        expect(response.body.Materials).toHaveLength(2);
        expect(response.body.userId).toBe(user.id);

        const associatedFabric = response.body.Materials.find(
            material => material.id === fabric.id
        );

        expect(associatedFabric.ProjectMaterial.quantityUsed).toBe(0.75);
        expect(associatedFabric.userId).toBe(user.id);
    });

    test('should associate one material with multiple projects', async () => {
        const material = await Material.create({
            name: 'Cotton Fabric',
            category: 'Fabric',
            quantity: 5,
            unit: 'Yards',
            userId: user.id
        });

        const projectOne = await Project.create({
            name: 'Tote Bag',
            userId: user.id
        });

        const projectTwo = await Project.create({
            name: 'Zipper Pouch',
            userId: user.id
        });

        await projectOne.addMaterial(material, {
            through: { quantityUsed: 1 }
        });

        await projectTwo.addMaterial(material, {
            through: { quantityUsed: 0.5 }
        });

        const projects = await material.getProjects();

        expect(projects).toHaveLength(2);
        expect(projects.every(project => project.userId === user.id)).toBe(true);
    });

    test('should reject negative material usage quantities', async () => {
        const project = await Project.create({
            name: 'Test Project',
            userId: user.id
        });

        const material = await Material.create({
            name: 'Cotton Fabric',
            category: 'Fabric',
            quantity: 5,
            unit: 'Yards',
            userId: user.id
        });

        await expect(
            ProjectMaterial.create({
                projectId: project.id,
                materialId: material.id,
                quantityUsed: -1
            })
        ).rejects.toThrow();

        expect(await ProjectMaterial.count()).toBe(0);
    });

    test('should preserve materials when a project is deleted', async () => {
        const project = await Project.create({
            name: 'Test Project',
            userId: user.id
        });

        const material = await Material.create({
            name: 'Cotton Fabric',
            category: 'Fabric',
            quantity: 5,
            unit: 'Yards',
            userId: user.id
        });

        await project.addMaterial(material, {
            through: { quantityUsed: 1 }
        });

        const response = await request(app)
            .delete(`/api/projects/${project.id}`)
            .set('Authorization', authorization);

        expect(response.statusCode).toBe(200);

        const existingMaterial = await Material.findByPk(material.id);

        expect(existingMaterial).not.toBeNull();
        expect(existingMaterial.quantity).toBe(5);
        expect(existingMaterial.userId).toBe(user.id);
        expect(await ProjectMaterial.count()).toBe(0);
    });

    test('should preserve projects when a material is deleted', async () => {
        const project = await Project.create({
            name: 'Test Project',
            userId: user.id
        });

        const material = await Material.create({
            name: 'Cotton Fabric',
            category: 'Fabric',
            quantity: 5,
            unit: 'Yards',
            userId: user.id
        });

        await project.addMaterial(material, {
            through: { quantityUsed: 1 }
        });

        const response = await request(app)
            .delete(`/api/materials/${material.id}`)
            .set('Authorization', authorization);

        expect(response.statusCode).toBe(200);

        const existingProject = await Project.findByPk(project.id);

        expect(existingProject).not.toBeNull();
        expect(existingProject.userId).toBe(user.id);
        expect(await ProjectMaterial.count()).toBe(0);
    });

});