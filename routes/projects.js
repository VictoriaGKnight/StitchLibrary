const express = require('express');
const router = express.Router();

const {
    Project,
    SewingPattern,
    EmbroideryDesign,
    Material,
    ProjectMaterial
} = require('../database/setup');

const { authenticateToken } = require('../middleware/auth');
const {
    authorizeRoles,
    canAccessResource,
    getOwnershipFilter
} = require('../middleware/authorize');
const { buildQueryFilters } = require('../utils/queryFilters');
const { validateId } = require('../middleware/validateId');

// Require authentication and an authorized role for all project endpoints
router.use(authenticateToken);
router.use(authorizeRoles('member', 'admin'));

// Validate project and material ID parameters
router.param('id', validateId);
router.param('materialId', validateId);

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
        if (!Number.isInteger(resourceId) ||
            resourceId <= 0 ||
            resourceId > 2147483647) {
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

// Validate the quantity of material used
function isValidQuantityUsed(quantityUsed) {
    return typeof quantityUsed === 'number' &&
        Number.isFinite(quantityUsed) &&
        quantityUsed >= 0.000001;
}

// Retrieve a project and verify access permissions
async function getAuthorizedProject(projectId, user) {
    const project = await Project.findByPk(projectId);

    if (!project) {
        return {
            status: 404,
            error: 'Project not found.'
        };
    }

    if (!canAccessResource(user, project)) {
        return {
            status: 403,
            error: 'You do not have permission to access this project.'
        };
    }

    return { project };
}

// GET all projects with associated resources and optional search and filtering
router.get('/', async (req, res, next) => {
    try {
        const filters = buildQueryFilters(
            req.query,
            ['status'],
            ['Project.name']
        );

        const projects = await Project.findAll({
            where: {
                ...getOwnershipFilter(req.user),
                ...filters
            },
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

// GET all materials assigned to a project
router.get('/:id/materials', async (req, res, next) => {
    try {
        const result = await getAuthorizedProject(
            req.params.id,
            req.user
        );

        if (result.error) {
            return res.status(result.status).json({
                error: result.error
            });
        }

        const materials = await result.project.getMaterials({
            joinTableAttributes: ['quantityUsed'],
            order: [['id', 'ASC']]
        });

        res.status(200).json(materials);
    } catch (error) {
        next(error);
    }
});

// POST assign a material to a project
router.post('/:id/materials', async (req, res, next) => {
    try {
        const result = await getAuthorizedProject(
            req.params.id,
            req.user
        );

        if (result.error) {
            return res.status(result.status).json({
                error: result.error
            });
        }

        const project = result.project;
        const { materialId, quantityUsed } = req.body || {};

        // Validate the material ID
        if (!Number.isInteger(materialId) ||
            materialId <= 0 ||
            materialId > 2147483647) {
            return res.status(400).json({
                error: 'Material ID must be a positive integer.'
            });
        }

        // Validate the quantity used
        if (!isValidQuantityUsed(quantityUsed)) {
            return res.status(400).json({
                error: 'Quantity used must be a number of at least 0.000001.'
            });
        }

        const material = await Material.findByPk(materialId);

        if (!material) {
            return res.status(404).json({
                error: 'Material not found.'
            });
        }

        // Verify that the material belongs to the project's owner
        if (material.userId !== project.userId) {
            return res.status(403).json({
                error: 'The material must belong to the project\'s owner.'
            });
        }

        // Prevent duplicate material assignments
        const existingAssignment = await ProjectMaterial.findOne({
            where: {
                projectId: project.id,
                materialId: material.id
            }
        });

        if (existingAssignment) {
            return res.status(409).json({
                error: 'This material is already assigned to the project.'
            });
        }

        const assignment = await ProjectMaterial.create({
            projectId: project.id,
            materialId: material.id,
            quantityUsed
        });

        res.status(201).json(assignment);
    } catch (error) {
        next(error);
    }
});

// PUT update the quantity of material used in a project
router.put('/:id/materials/:materialId', async (req, res, next) => {
    try {
        const result = await getAuthorizedProject(
            req.params.id,
            req.user
        );

        if (result.error) {
            return res.status(result.status).json({
                error: result.error
            });
        }

        const { quantityUsed } = req.body || {};

        // Validate the quantity used
        if (!isValidQuantityUsed(quantityUsed)) {
            return res.status(400).json({
                error: 'Quantity used must be a number of at least 0.000001.'
            });
        }

        const assignment = await ProjectMaterial.findOne({
            where: {
                projectId: result.project.id,
                materialId: req.params.materialId
            }
        });

        if (!assignment) {
            return res.status(404).json({
                error: 'Material assignment not found.'
            });
        }

        await assignment.update({
            quantityUsed
        });

        res.status(200).json(assignment);
    } catch (error) {
        next(error);
    }
});

// DELETE remove a material from a project
router.delete('/:id/materials/:materialId', async (req, res, next) => {
    try {
        const result = await getAuthorizedProject(
            req.params.id,
            req.user
        );

        if (result.error) {
            return res.status(result.status).json({
                error: result.error
            });
        }

        const assignment = await ProjectMaterial.findOne({
            where: {
                projectId: result.project.id,
                materialId: req.params.materialId
            }
        });

        if (!assignment) {
            return res.status(404).json({
                error: 'Material assignment not found.'
            });
        }

        await assignment.destroy();

        res.status(200).json({
            message: 'Material removed from project successfully.'
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;