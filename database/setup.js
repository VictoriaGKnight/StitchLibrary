require('dotenv').config();

const { Sequelize } = require('sequelize');
const path = require('path');

// Import database models
const SewingPatternModel = require('./models/SewingPattern');
const EmbroideryDesignModel = require('./models/EmbroideryDesign');
const ProjectModel = require('./models/Project');
const MaterialModel = require('./models/Material');
const ProjectMaterialModel = require('./models/ProjectMaterial');
const UserModel = require('./models/User');
const RevokedTokenModel = require('./models/RevokedToken');

// Determine the current application environment
const isProduction = process.env.NODE_ENV === 'production';
const isTest = process.env.NODE_ENV === 'test';

// Require a database connection URL in production
if (isProduction && !process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required in production.');
}

// Configure Sequelize based on the application environment
const sequelize = isProduction
    ? new Sequelize(process.env.DATABASE_URL, {
        dialect: 'postgres',
        logging: false
    })
    : new Sequelize({
        dialect: 'sqlite',
        storage: isTest
            ? ':memory:'
            : path.join(
                __dirname,
                process.env.DB_NAME || 'stitchlibrary.db'
            ),
        logging: false
    });

// Initialize models
const SewingPattern = SewingPatternModel(sequelize);
const EmbroideryDesign = EmbroideryDesignModel(sequelize);
const Project = ProjectModel(sequelize);
const Material = MaterialModel(sequelize);
const ProjectMaterial = ProjectMaterialModel(sequelize);
const User = UserModel(sequelize);
const RevokedToken = RevokedTokenModel(sequelize);

// Sewing Pattern to Projects (one-to-many)
SewingPattern.hasMany(Project, {
    foreignKey: 'sewingPatternId',
    onDelete: 'SET NULL',
    onUpdate: 'CASCADE'
});

Project.belongsTo(SewingPattern, {
    foreignKey: 'sewingPatternId'
});

// Embroidery Design to Projects (one-to-many)
EmbroideryDesign.hasMany(Project, {
    foreignKey: 'embroideryDesignId',
    onDelete: 'SET NULL',
    onUpdate: 'CASCADE'
});

Project.belongsTo(EmbroideryDesign, {
    foreignKey: 'embroideryDesignId'
});

// Many-to-many relationship between projects and materials
Project.belongsToMany(Material, {
    through: ProjectMaterial,
    foreignKey: 'projectId',
    otherKey: 'materialId',
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE'
});

Material.belongsToMany(Project, {
    through: ProjectMaterial,
    foreignKey: 'materialId',
    otherKey: 'projectId',
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE'
});

// One-to-many relationships between users and their resources
const userResources = [
    SewingPattern,
    EmbroideryDesign,
    Project,
    Material
];

userResources.forEach((resource) => {
    User.hasMany(resource, {
        foreignKey: {
            name: 'userId',
            allowNull: false
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
    });

    resource.belongsTo(User, {
        foreignKey: {
            name: 'userId',
            allowNull: false
        }
    });
});

// Connect to the database and create tables
async function initializeDatabase() {
    await sequelize.authenticate();
    await sequelize.sync();
    console.log('Database initialized successfully.');
}

// Allow database setup to run directly from the terminal
if (require.main === module) {
    initializeDatabase()
        .catch((error) => {
            console.error('Database initialization failed:', error.message);
            process.exitCode = 1;
        })
        .finally(() => sequelize.close());
}

// Export the database connection and models
module.exports = {
    sequelize,
    SewingPattern,
    EmbroideryDesign,
    Project,
    Material,
    ProjectMaterial,
    User,
    RevokedToken,
    initializeDatabase
};