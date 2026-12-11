const { DataTypes } = require('sequelize');

// Defines the structure of the Sewing Patterns table
module.exports = (sequelize) => {
    const SewingPattern = sequelize.define('SewingPattern', {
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
        category: {
            type: DataTypes.STRING,
            allowNull: false,
            validate: {
                notEmpty: true
            }
        },
        difficulty: {
            type: DataTypes.STRING,
            allowNull: false,
            defaultValue: 'Beginner',
            validate: {
                isIn: [['Beginner', 'Intermediate', 'Advanced']]
            }
        },
        fabricRequirements: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        fileLocation: {
            type: DataTypes.STRING,
            allowNull: true
        },
        notes: {
            type: DataTypes.TEXT,
            allowNull: true
        }
    });

    return SewingPattern;
};