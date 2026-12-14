const bcrypt = require('bcrypt');

const {
    sequelize,
    SewingPattern,
    EmbroideryDesign,
    Project,
    Material,
    User
} = require('./setup');

// Populate the database with sample records
async function seedDatabase() {
    try {
        // Prevent accidental seeding in production
        if (process.env.NODE_ENV !== 'development') {
            throw new Error('Seeding is only allowed in development.');
        }

        // Prevent accidental resetting of previous databases
        if (process.env.DB_NAME !== 'stitchlibrary-v3.db') {
            throw new Error('Seeding requires the development v3 database.');
        }

        // Reset database tables
        await sequelize.sync({ force: true });

        // Hash development account passwords
        const hashedPassword = await bcrypt.hash('TestPassword123!', 12);

        // Create administrator account
        const admin = await User.create({
            name: 'Test Administrator',
            email: 'admin@example.com',
            password: hashedPassword,
            role: 'admin'
        });

        // Create first member account
        const member = await User.create({
            name: 'Test Member',
            email: 'member@example.com',
            password: hashedPassword,
            role: 'member'
        });

        // Create second member account
        const member2 = await User.create({
            name: 'Second Member',
            email: 'member2@example.com',
            password: hashedPassword,
            role: 'member'
        });

        // Create sample sewing patterns
        const patterns = await SewingPattern.bulkCreate([
            {
                name: 'Wristlet Key Fob',
                category: 'Accessories',
                difficulty: 'Beginner',
                fabricRequirements: 'Cotton fabric and interfacing',
                fileLocation: 'patterns/wristlet.pdf',
                notes: 'Requires key fob hardware.',
                userId: member.id
            },
            {
                name: 'Boxy Zipper Pouch',
                category: 'Bags',
                difficulty: 'Intermediate',
                fabricRequirements: 'Exterior fabric, lining, and batting',
                fileLocation: 'patterns/boxy-pouch.pdf',
                notes: 'Use a 12-inch zipper.',
                userId: member.id
            },
            {
                name: 'Quilted Tote Bag',
                category: 'Bags',
                difficulty: 'Intermediate',
                fabricRequirements: 'Cotton fabric, lining, and batting',
                fileLocation: 'patterns/tote-bag.pdf',
                notes: 'Add reinforced straps.',
                userId: member.id
            },
            {
                name: 'Book Sleeve',
                category: 'Accessories',
                difficulty: 'Beginner',
                fabricRequirements: 'Cotton fabric and fusible fleece',
                fileLocation: 'patterns/book-sleeve.pdf',
                notes: 'Adjust dimensions for different book sizes.',
                userId: member2.id
            }
        ], { validate: true });

        // Create sample embroidery designs
        const designs = await EmbroideryDesign.bulkCreate([
            {
                name: 'Floral Monogram',
                category: 'Monograms',
                dimensions: '5 x 7 inches',
                stitchCount: 8500,
                fileFormat: 'PES',
                fileLocation: 'designs/floral-monogram.pes',
                userId: member.id
            },
            {
                name: 'Christmas Bow',
                category: 'Holiday',
                dimensions: '4 x 4 inches',
                stitchCount: 4200,
                fileFormat: 'PES',
                fileLocation: 'designs/christmas-bow.pes',
                userId: member.id
            },
            {
                name: 'Wildflower Bouquet',
                category: 'Floral',
                dimensions: '5 x 7 inches',
                stitchCount: 12500,
                fileFormat: 'PES',
                fileLocation: 'designs/wildflowers.pes',
                userId: member2.id
            },
            {
                name: 'Script Alphabet',
                category: 'Lettering',
                dimensions: '2 x 2 inches',
                stitchCount: 1800,
                fileFormat: 'PES',
                fileLocation: 'designs/script-alphabet.pes',
                userId: member2.id
            }
        ], { validate: true });

        // Create projects with different relationships
        await Project.bulkCreate([
            {
                name: 'Personalized Floral Tote Bag',
                description: 'Quilted tote bag with a floral monogram.',
                status: 'In Progress',
                sewingPatternId: patterns[2].id,
                embroideryDesignId: designs[0].id,
                userId: member.id
            },
            {
                name: 'Christmas Tea Towel',
                description: 'Embroidered tea towel for a Christmas gift.',
                status: 'Planned',
                sewingPatternId: null,
                embroideryDesignId: designs[1].id,
                userId: member.id
            },
            {
                name: 'Matching Zipper Pouch',
                description: 'Pink floral fabric zipper pouch.',
                status: 'Finished',
                sewingPatternId: patterns[1].id,
                embroideryDesignId: null,
                userId: member.id
            },
            {
                name: 'Personalized Book Sleeve',
                description: 'Padded book sleeve with embroidered initials.',
                status: 'Planned',
                sewingPatternId: patterns[3].id,
                embroideryDesignId: designs[3].id,
                userId: member2.id
            },
            {
                name: 'Sewing Room Organization',
                description: 'Organize sewing and embroidery supplies.',
                status: 'Planned',
                sewingPatternId: null,
                embroideryDesignId: null,
                userId: member2.id
            }
        ], { validate: true });

        // Create sample material inventory
        await Material.bulkCreate([
            {
                name: 'Floral Cotton Fabric',
                category: 'Fabric',
                quantity: 2.5,
                unit: 'Yards',
                color: 'Pink',
                notes: 'Reserved for bags and accessories.',
                userId: member.id
            },
            {
                name: 'Solid Cotton Fabric',
                category: 'Fabric',
                quantity: 3,
                unit: 'Yards',
                color: 'Cream',
                notes: 'Used for lining.',
                userId: member.id
            },
            {
                name: 'Embroidery Thread',
                category: 'Thread',
                quantity: 4,
                unit: 'Spools',
                color: 'White',
                userId: member.id
            },
            {
                name: 'Cutaway Stabilizer',
                category: 'Stabilizer',
                quantity: 10,
                unit: 'Sheets',
                color: 'White',
                userId: member2.id
            },
            {
                name: '12-inch Zipper',
                category: 'Hardware',
                quantity: 6,
                unit: 'Pieces',
                color: 'Pink',
                userId: member.id
            },
            {
                name: 'Fusible Fleece',
                category: 'Interfacing',
                quantity: 0.75,
                unit: 'Yards',
                color: 'White',
                userId: member2.id
            },
            {
                name: 'Key Fob Hardware',
                category: 'Hardware',
                quantity: 0,
                unit: 'Pieces',
                color: 'Silver',
                notes: 'Needs to be restocked.',
                userId: member.id
            }
        ], { validate: true });

        // Display a summary of inserted records
        console.log('Database seeded successfully!');
        console.log(`Users: ${await User.count()}`);
        console.log(`Sewing Patterns: ${await SewingPattern.count()}`);
        console.log(`Embroidery Designs: ${await EmbroideryDesign.count()}`);
        console.log(`Projects: ${await Project.count()}`);
        console.log(`Materials: ${await Material.count()}`);

        // Display development account information
        console.log('\nDevelopment Accounts:');
        console.log(`Administrator: ${admin.email}`);
        console.log(`Member 1: ${member.email}`);
        console.log(`Member 2: ${member2.email}`);

    } catch (error) {
        console.error('Database seeding failed:', error.message);
        process.exitCode = 1;
    } finally {
        await sequelize.close();
    }
}

seedDatabase();