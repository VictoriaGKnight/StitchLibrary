const { Op, Sequelize } = require('sequelize');

// Build search and filtering conditions for resource queries
function buildQueryFilters(query, allowedFilters = [], searchFields = ['name']) {
    const where = {};

    // Search across the specified fields
    if (typeof query.search === 'string' && query.search.trim()) {
        const searchTerm = query.search.trim().toLowerCase();

        where[Op.or] = searchFields.map(field =>
            Sequelize.where(
                Sequelize.fn('LOWER', Sequelize.col(field)),
                {
                    [Op.like]: `%${searchTerm}%`
                }
            )
        );
    }

    // Apply supported filters
    allowedFilters.forEach(field => {
        if (typeof query[field] === 'string' && query[field].trim()) {
            where[field] = query[field].trim();
        }
    });

    return where;
}

module.exports = { buildQueryFilters };