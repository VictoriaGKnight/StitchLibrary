// Restrict access based on user roles
function authorizeRoles(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                error: 'Authentication is required.'
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                error: 'You do not have permission to access this resource.'
            });
        }

        next();
    };
}

// Determine whether a user can access a specific resource
function canAccessResource(user, resource) {
    if (!user || !resource) {
        return false;
    }

    return user.role === 'admin' ||
        resource.userId === user.id;
}

// Filter resource queries based on user ownership
function getOwnershipFilter(user) {
    if (!user) {
        throw new Error('Authenticated user is required.');
    }

    if (user.role === 'admin') {
        return {};
    }

    return {
        userId: user.id
    };
}

module.exports = {
    authorizeRoles,
    canAccessResource,
    getOwnershipFilter
};