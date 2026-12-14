const express = require('express');
const { EmbroideryDesign } = require('../database/setup');
const { authenticateToken } = require('../middleware/auth');
const {
    authorizeRoles,
    canAccessResource,
    getOwnershipFilter
} = require('../middleware/authorize');
const { buildQueryFilters } = require('../utils/queryFilters');
const { validateId } = require('../middleware/validateId');

const router = express.Router();

// Require authentication and an authorized role for all design endpoints
router.use(authenticateToken);
router.use(authorizeRoles('member', 'admin'));

// Validate resource ID parameters
router.param('id', validateId);

// Fields accepted when creating or updating embroidery designs
const DESIGN_FIELDS = [
    'name',
    'category',
    'dimensions',
    'stitchCount',
    'fileFormat',
    'fileLocation'
];

// GET all embroidery designs with optional search and filtering
router.get('/', async (req, res, next) => {
    try {
        const filters = buildQueryFilters(
            req.query,
            ['category', 'fileFormat'],
            ['name']
        );

        const designs = await EmbroideryDesign.findAll({
            where: {
                ...getOwnershipFilter(req.user),
                ...filters
            },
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

        if (!canAccessResource(req.user, design)) {
            return res.status(403).json({
                error: 'You do not have permission to access this embroidery design.'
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
        const design = await EmbroideryDesign.create({
            ...req.body,
            userId: req.user.id
        }, {
            fields: [...DESIGN_FIELDS, 'userId']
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

        if (!canAccessResource(req.user, design)) {
            return res.status(403).json({
                error: 'You do not have permission to update this embroidery design.'
            });
        }

        await design.update(req.body, {
            fields: DESIGN_FIELDS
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

        if (!canAccessResource(req.user, design)) {
            return res.status(403).json({
                error: 'You do not have permission to delete this embroidery design.'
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