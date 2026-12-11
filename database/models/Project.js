const { DataTypes } = require('sequelize');

// Defines the structure of the Projects table
module.exports = (sequelize) => {
    const Project = sequelize.define('Project', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        name: {
            type: DataTypes.STRING,
            allowNull: false,
            validate: {
                notEmpty: true
            }
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        status: {
            type: DataTypes.STRING,
            allowNull: false,
            defaultValue: 'Planned',
            validate: {
                isIn: [['Planned', 'In Progress', 'Finished']]
            }
        },
        sewingPatternId: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        embroideryDesignId: {
            type: DataTypes.INTEGER,
            allowNull: true
        }
    });

    return Project;
};