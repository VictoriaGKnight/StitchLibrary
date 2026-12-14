const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
    const RevokedToken = sequelize.define('RevokedToken', {
        jti: {
            type: DataTypes.STRING,
            primaryKey: true,
            allowNull: false
        },
        expiresAt: {
            type: DataTypes.DATE,
            allowNull: false
        }
    });

    return RevokedToken;
};