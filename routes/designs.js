const express = require('express');
const { EmbroideryDesign } = require('../database/setup');

const router = express.Router();

// GET all embroidery designs
router.get('/', async (req, res, next) => {
    try {
        const designs = await EmbroideryDesign.findAll({
            order: [['id', 'ASC']]
        });

        res.status(200).json(designs);
    } catch (error) {
        next(error);
    }
});

// GET an embroidery design by ID
router.get('/:id', async (req, res, next) => {
    try {
        const design = await EmbroideryDesign.findByPk(req.params.id);

        if (!design) {
            return res.status(404).json({
                error: 'Embroidery design not found.'
            });
        }

        res.status(200).json(design);
    } catch (error) {
        next(error);
    }
});

// POST a new embroidery design
router.post('/', async (req, res, next) => {
    try {
        const design = await EmbroideryDesign.create(req.body, {
            fields: [
                'name',
                'category',
                'dimensions',
                'stitchCount',
                'fileFormat',
                'fileLocation'
            ]
        });

        res.status(201).json(design);
    } catch (error) {
        next(error);
    }
});

// PUT update an existing embroidery design
router.put('/:id', async (req, res, next) => {
    try {
        const design = await EmbroideryDesign.findByPk(req.params.id);

        if (!design) {
            return res.status(404).json({
                error: 'Embroidery design not found.'
            });
        }

        await design.update(req.body, {
            fields: [
                'name',
                'category',
                'dimensions',
                'stitchCount',
                'fileFormat',
                'fileLocation'
            ]
        });

        res.status(200).json(design);
    } catch (error) {
        next(error);
    }
});

// DELETE an embroidery design
router.delete('/:id', async (req, res, next) => {
    try {
        const design = await EmbroideryDesign.findByPk(req.params.id);

        if (!design) {
            return res.status(404).json({
                error: 'Embroidery design not found.'
            });
        }

        await design.destroy();

        res.status(200).json({
            message: 'Embroidery design deleted successfully.'
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;