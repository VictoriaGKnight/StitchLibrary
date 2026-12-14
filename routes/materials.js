const express = require('express');
const { Op } = require('sequelize');
const { Material } = require('../database/setup');
const { authenticateToken } = require('../middleware/auth');
const {
    authorizeRoles,
    canAccessResource,
    getOwnershipFilter
} = require('../middleware/authorize');
const { buildQueryFilters } = require('../utils/queryFilters');
const { validateId } = require('../middleware/validateId');

const router = express.Router();

// Require authentication and an authorized role for all material endpoints
router.use(authenticateToken);
router.use(authorizeRoles('member', 'admin'));

// Validate resource ID parameters
router.param('id', validateId);

// Fields accepted when creating or updating materials
const MATERIAL_FIELDS = [
    'name',
    'category',
    'quantity',
    'unit',
    'color',
    'notes'
];

// GET all materials with optional search and filtering
router.get('/', async (req, res, next) => {
    try {
        const filters = buildQueryFilters(
            req.query,
            ['category'],
            ['name']
        );

        // Filter materials by stock availability
        if (req.query.stock !== undefined) {
            if (req.query.stock === 'in-stock') {
                filters.quantity = {
                    [Op.gt]: 0
                };
            } else if (req.query.stock === 'out-of-stock') {
                filters.quantity = 0;
            } else {
                return res.status(400).json({
                    error: 'Stock must be in-stock or out-of-stock.'
                });
            }
        }

        const materials = await Material.findAll({
            where: {
                ...getOwnershipFilter(req.user),
                ...filters
            },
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

        if (!canAccessResource(req.user, material)) {
            return res.status(403).json({
                error: 'You do not have permission to access this material.'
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
        const material = await Material.create({
            ...req.body,
            userId: req.user.id
        }, {
            fields: [...MATERIAL_FIELDS, 'userId']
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

        if (!canAccessResource(req.user, material)) {
            return res.status(403).json({
                error: 'You do not have permission to update this material.'
            });
        }

        await material.update(req.body, {
            fields: MATERIAL_FIELDS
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

        if (!canAccessResource(req.user, material)) {
            return res.status(403).json({
                error: 'You do not have permission to delete this material.'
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