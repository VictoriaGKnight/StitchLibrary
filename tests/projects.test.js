const request = require('supertest');
const app = require('../server');
const {
    sequelize,
    Project,
    SewingPattern,
    EmbroideryDesign
} = require('../database/setup');

// Reset the test database before each test
beforeEach(async () => {
    await sequelize.sync({ force: true });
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
        await Project.create(sampleProject);

        const response = await request(app)
            .get('/api/projects');

        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveLength(1);
        expect(response.body[0].name).toBe(sampleProject.name);
    });

    // Test retrieving a single project
    test('GET /api/projects/:id returns a project', async () => {
        const project = await Project.create(sampleProject);

        const response = await request(app)
            .get(`/api/projects/${project.id}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.id).toBe(project.id);
        expect(response.body.name).toBe(sampleProject.name);
    });

    // Test creating a project
    test('POST /api/projects creates a project', async () => {
        const response = await request(app)
            .post('/api/projects')
            .send(sampleProject);

        expect(response.statusCode).toBe(201);
        expect(response.body.name).toBe(sampleProject.name);
        expect(response.body.id).toBeDefined();

        const project = await Project.findByPk(response.body.id);
        expect(project).not.toBeNull();
    });

    // Test updating a project
    test('PUT /api/projects/:id updates a project', async () => {
        const project = await Project.create(sampleProject);

        const response = await request(app)
            .put(`/api/projects/${project.id}`)
            .send({
                name: 'Updated Tote Bag Project',
                status: 'In Progress'
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.name).toBe('Updated Tote Bag Project');
        expect(response.body.status).toBe('In Progress');
    });

    // Test deleting a project
    test('DELETE /api/projects/:id deletes a project', async () => {
        const project = await Project.create(sampleProject);

        const response = await request(app)
            .delete(`/api/projects/${project.id}`);

        expect(response.statusCode).toBe(200);

        const deletedProject = await Project.findByPk(project.id);
        expect(deletedProject).toBeNull();
    });

    // Test retrieving a nonexistent project
    test('GET /api/projects/:id returns 404 when not found', async () => {
        const response = await request(app)
            .get('/api/projects/999');

        expect(response.statusCode).toBe(404);
        expect(response.body.error).toBeDefined();
    });

    // Test missing required fields
    test('POST /api/projects rejects missing required fields', async () => {
        const response = await request(app)
            .post('/api/projects')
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
            difficulty: 'Beginner'
        });

        const design = await EmbroideryDesign.create({
            name: 'Test Floral Design',
            category: 'Floral',
            fileFormat: 'PES'
        });

        const response = await request(app)
            .post('/api/projects')
            .send({
                ...sampleProject,
                sewingPatternId: pattern.id,
                embroideryDesignId: design.id
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.sewingPatternId).toBe(pattern.id);
        expect(response.body.embroideryDesignId).toBe(design.id);
        expect(response.body.SewingPattern.name).toBe(pattern.name);
        expect(response.body.EmbroideryDesign.name).toBe(design.name);
    });

    // Test invalid foreign key references
    test('POST /api/projects rejects invalid foreign keys', async () => {
        const response = await request(app)
            .post('/api/projects')
            .send({
                ...sampleProject,
                sewingPatternId: 999
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.error).toBe(
            'The referenced sewing pattern or embroidery design does not exist.'
        );
    });

    // Test preserving projects when a related pattern is deleted
    test('Deleting a sewing pattern preserves related projects', async () => {
        const pattern = await SewingPattern.create({
            name: 'Test Pattern',
            category: 'Bags',
            difficulty: 'Beginner'
        });

        const project = await Project.create({
            ...sampleProject,
            sewingPatternId: pattern.id
        });

        await pattern.destroy();

        const updatedProject = await Project.findByPk(project.id);

        expect(updatedProject).not.toBeNull();
        expect(updatedProject.sewingPatternId).toBeNull();
    });

});