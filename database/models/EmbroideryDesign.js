const { DataTypes } = require('sequelize');

// Defines the structure of the Embroidery Designs table
module.exports = (sequelize) => {
    const EmbroideryDesign = sequelize.define('EmbroideryDesign', {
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
        dimensions: {
            type: DataTypes.STRING,
            allowNull: true
        },
        stitchCount: {
            type: DataTypes.INTEGER,
            allowNull: true,
            validate: {
                isInt: true,
                min: 1
            }
        },
        fileFormat: {
            type: DataTypes.STRING,
            allowNull: false,
            validate: {
                notEmpty: true
            }
        },
        fileLocation: {
            type: DataTypes.STRING,
            allowNull: true
        }
    });

    return EmbroideryDesign;
};