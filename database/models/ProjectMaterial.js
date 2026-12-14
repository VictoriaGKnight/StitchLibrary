const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
    const ProjectMaterial = sequelize.define('ProjectMaterial', {
        projectId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            primaryKey: true
        },
        materialId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            primaryKey: true
        },
        quantityUsed: {
            type: DataTypes.FLOAT,
            allowNull: false,
            validate: {
                isFloat: true,
                min: 0.000001
            }
        }
    });

    return ProjectMaterial;
};