const express = require('express');
const { Material } = require('../database/setup');

const router = express.Router();

// GET all materials
router.get('/', async (req, res, next) => {
    try {
        const materials = await Material.findAll({
            order: [['id', 'ASC']]
        });

        res.status(200).json(materials);
    } catch (error) {
        next(error);
    }
});

// GET a material by ID
router.get('/:id', async (req, res, next) => {
    try {
        const material = await Material.findByPk(req.params.id);

        if (!material) {
            return res.status(404).json({
                error: 'Material not found.'
            });
        }

        res.status(200).json(material);
    } catch (error) {
        next(error);
    }
});

// POST a new material
router.post('/', async (req, res, next) => {
    try {
        const material = await Material.create(req.body, {
            fields: [
                'name',
                'category',
                'quantity',
                'unit',
                'color',
                'notes'
            ]
        });

        res.status(201).json(material);
    } catch (error) {
        next(error);
    }
});

// PUT update an existing material
router.put('/:id', async (req, res, next) => {
    try {
        const material = await Material.findByPk(req.params.id);

        if (!material) {
            return res.status(404).json({
                error: 'Material not found.'
            });
        }

        await material.update(req.body, {
            fields: [
                'name',
                'category',
                'quantity',
                'unit',
                'color',
                'notes'
            ]
        });

        res.status(200).json(material);
    } catch (error) {
        next(error);
    }
});

// DELETE a material
router.delete('/:id', async (req, res, next) => {
    try {
        const material = await Material.findByPk(req.params.id);

        if (!material) {
            return res.status(404).json({
                error: 'Material not found.'
            });
        }

        await material.destroy();

        res.status(200).json({
            message: 'Material deleted successfully.'
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;