const express = require('express');
const router = express.Router();

const { Project, SewingPattern, EmbroideryDesign, Material } = require('../database/setup');

// Fields accepted when creating or updating projects
const PROJECT_FIELDS = [
    'name',
    'description',
    'status',
    'sewingPatternId',
    'embroideryDesignId'
];

// Related resources included in project responses
const PROJECT_INCLUDES = [
    SewingPattern,
    EmbroideryDesign,
    {
        model: Material,
        through: {
            attributes: ['quantityUsed']
        } 
    }
];

// GET all projects with associated patterns and designs
router.get('/', async (req, res, next) => {
    try {
        const projects = await Project.findAll({
            include: PROJECT_INCLUDES,
            order: [['id', 'ASC']]
        });

        res.status(200).json(projects);
    } catch (error) {
        next(error);
    }
});

// GET a project by ID
router.get('/:id', async (req, res, next) => {
    try {
        const project = await Project.findByPk(req.params.id, {
            include: PROJECT_INCLUDES
        });

        if (!project) {
            return res.status(404).json({
                error: 'Project not found.'
            });
        }

        res.status(200).json(project);
    } catch (error) {
        next(error);
    }
});

// POST a new project
router.post('/', async (req, res, next) => {
    try {
        const project = await Project.create(req.body, {
            fields: PROJECT_FIELDS
        });

        await project.reload({
            include: PROJECT_INCLUDES
        });

        res.status(201).json(project);
    } catch (error) {
        next(error);
    }
});

// PUT update an existing project
router.put('/:id', async (req, res, next) => {
    try {
        const project = await Project.findByPk(req.params.id);

        if (!project) {
            return res.status(404).json({
                error: 'Project not found.'
            });
        }

        await project.update(req.body, {
            fields: PROJECT_FIELDS
        });

        await project.reload({
            include: PROJECT_INCLUDES
        });

        res.status(200).json(project);
    } catch (error) {
        next(error);
    }
});

// DELETE a project
router.delete('/:id', async (req, res, next) => {
    try {
        const project = await Project.findByPk(req.params.id);

        if (!project) {
            return res.status(404).json({
                error: 'Project not found.'
            });
        }

        await project.destroy();

        res.status(200).json({
            message: 'Project deleted successfully.'
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;