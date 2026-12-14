const express = require('express');
const router = express.Router();

const {
    Project,
    SewingPattern,
    EmbroideryDesign,
    Material
} = require('../database/setup');

const { authenticateToken } = require('../middleware/auth');
const {
    authorizeRoles,
    canAccessResource,
    getOwnershipFilter
} = require('../middleware/authorize');

// Require authentication and an authorized role for all project endpoints
router.use(authenticateToken);
router.use(authorizeRoles('member', 'admin'));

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

// Validate ownership of associated patterns and designs
async function validateProjectRelationships(data, ownerId) {
    const relationships = [
        {
            field: 'sewingPatternId',
            model: SewingPattern,
            name: 'sewing pattern'
        },
        {
            field: 'embroideryDesignId',
            model: EmbroideryDesign,
            name: 'embroidery design'
        }
    ];

    for (const relationship of relationships) {
        const resourceId = data[relationship.field];

        // Allow optional relationships to remain empty
        if (resourceId === undefined || resourceId === null) {
            continue;
        }

        // Validate the referenced resource ID
        if (!Number.isInteger(resourceId) || resourceId <= 0) {
            return {
                status: 400,
                error: `${relationship.field} must be a positive integer or null.`
            };
        }

        const resource = await relationship.model.findByPk(resourceId);

        // Verify that the referenced resource exists
        if (!resource) {
            return {
                status: 400,
                error: `The referenced ${relationship.name} does not exist.`
            };
        }

        // Verify that the resource belongs to the project's owner
        if (resource.userId !== ownerId) {
            return {
                status: 403,
                error: `The referenced ${relationship.name} must belong to the project's owner.`
            };
        }
    }

    return null;
}

// GET all projects with associated patterns and designs
router.get('/', async (req, res, next) => {
    try {
        const projects = await Project.findAll({
            where: getOwnershipFilter(req.user),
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

        if (!canAccessResource(req.user, project)) {
            return res.status(403).json({
                error: 'You do not have permission to access this project.'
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
        const relationshipError = await validateProjectRelationships(
            req.body || {},
            req.user.id
        );

        if (relationshipError) {
            return res.status(relationshipError.status).json({
                error: relationshipError.error
            });
        }

        const project = await Project.create({
            ...req.body,
            userId: req.user.id
        }, {
            fields: [...PROJECT_FIELDS, 'userId']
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

        if (!canAccessResource(req.user, project)) {
            return res.status(403).json({
                error: 'You do not have permission to update this project.'
            });
        }

        const relationshipError = await validateProjectRelationships(
            req.body || {},
            project.userId
        );

        if (relationshipError) {
            return res.status(relationshipError.status).json({
                error: relationshipError.error
            });
        }

        await project.update(req.body || {}, {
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

        if (!canAccessResource(req.user, project)) {
            return res.status(403).json({
                error: 'You do not have permission to delete this project.'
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