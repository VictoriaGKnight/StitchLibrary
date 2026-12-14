const express = require('express');
const { SewingPattern } = require('../database/setup');
const { authenticateToken } = require('../middleware/auth');
const {
    authorizeRoles,
    canAccessResource,
    getOwnershipFilter
} = require('../middleware/authorize');

const router = express.Router();

// Require authentication and an authorized role for all pattern endpoints
router.use(authenticateToken);
router.use(authorizeRoles('member', 'admin'));

// Fields accepted when creating or updating sewing patterns
const PATTERN_FIELDS = [
    'name',
    'category',
    'difficulty',
    'fabricRequirements',
    'fileLocation',
    'notes'
];

// GET all sewing patterns
router.get('/', async (req, res, next) => {
    try {
        const patterns = await SewingPattern.findAll({
            where: getOwnershipFilter(req.user),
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

        if (!canAccessResource(req.user, pattern)) {
            return res.status(403).json({
                error: 'You do not have permission to access this sewing pattern.'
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
        const pattern = await SewingPattern.create({
            ...req.body,
            userId: req.user.id
        }, {
            fields: [...PATTERN_FIELDS, 'userId']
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

        if (!canAccessResource(req.user, pattern)) {
            return res.status(403).json({
                error: 'You do not have permission to update this sewing pattern.'
            });
        }

        await pattern.update(req.body, {
            fields: PATTERN_FIELDS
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

        if (!canAccessResource(req.user, pattern)) {
            return res.status(403).json({
                error: 'You do not have permission to delete this sewing pattern.'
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