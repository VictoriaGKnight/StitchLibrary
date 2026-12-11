const express = require('express');
const {
    Project,
    SewingPattern,
    EmbroideryDesign
} = require('../database/setup');

const router = express.Router();

// GET all projects with associated patterns and designs
router.get('/', async (req, res, next) => {
    try {
        const projects = await Project.findAll({
            include: [SewingPattern, EmbroideryDesign],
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
            include: [SewingPattern, EmbroideryDesign]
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
            fields: [
                'name',
                'description',
                'status',
                'sewingPatternId',
                'embroideryDesignId'
            ]
        });

        await project.reload({
            include: [SewingPattern, EmbroideryDesign]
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
            fields: [
                'name',
                'description',
                'status',
                'sewingPatternId',
                'embroideryDesignId'
            ]
        });

        await project.reload({
            include: [SewingPattern, EmbroideryDesign]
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