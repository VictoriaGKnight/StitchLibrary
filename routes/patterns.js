const express = require('express');
const { SewingPattern } = require('../database/setup');

const router = express.Router();

// GET all sewing patterns
router.get('/', async (req, res, next) => {
    try {
        const patterns = await SewingPattern.findAll({
            order: [['id', 'ASC']]
        });

        res.status(200).json(patterns);
    } catch (error) {
        next(error);
    }
});

// GET a sewing pattern by ID
router.get('/:id', async (req, res, next) => {
    try {
        const pattern = await SewingPattern.findByPk(req.params.id);

        if (!pattern) {
            return res.status(404).json({
                error: 'Sewing pattern not found.'
            });
        }

        res.status(200).json(pattern);
    } catch (error) {
        next(error);
    }
});

// POST a new sewing pattern
router.post('/', async (req, res, next) => {
    try {
        const pattern = await SewingPattern.create(req.body, {
            fields: [
                'name',
                'category',
                'difficulty',
                'fabricRequirements',
                'fileLocation',
                'notes'
            ]
        });

        res.status(201).json(pattern);
    } catch (error) {
        next(error);
    }
});

// PUT update an existing sewing pattern
router.put('/:id', async (req, res, next) => {
    try {
        const pattern = await SewingPattern.findByPk(req.params.id);

        if (!pattern) {
            return res.status(404).json({
                error: 'Sewing pattern not found.'
            });
        }

        await pattern.update(req.body, {
            fields: [
                'name',
                'category',
                'difficulty',
                'fabricRequirements',
                'fileLocation',
                'notes'
            ]
        });

        res.status(200).json(pattern);
    } catch (error) {
        next(error);
    }
});

// DELETE a sewing pattern
router.delete('/:id', async (req, res, next) => {
    try {
        const pattern = await SewingPattern.findByPk(req.params.id);

        if (!pattern) {
            return res.status(404).json({
                error: 'Sewing pattern not found.'
            });
        }

        await pattern.destroy();

        res.status(200).json({
            message: 'Sewing pattern deleted successfully.'
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;