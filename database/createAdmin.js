const bcrypt = require('bcrypt');
const { User } = require('./setup');

// Create the initial production administrator
async function createAdmin() {
    const name = process.env.ADMIN_NAME?.trim();
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;

    // Skip administrator creation if no credentials are configured
    if (!name && !email && !password) {
        return;
    }

    // Require all administrator credentials
    if (!name || !email || !password) {
        throw new Error(
            'ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD must all be configured.'
        );
    }

    // Check whether the account already exists
    const existingUser = await User.findOne({
        where: { email }
    });

    if (existingUser) {
        if (existingUser.role !== 'admin') {
            throw new Error(
                'The configured administrator email belongs to a non-admin account.'
            );
        }

        console.log('Administrator account already exists.');
        return;
    }

    // Validate the administrator password
    if (
        password.length < 12 ||
        Buffer.byteLength(password, 'utf8') > 72
    ) {
        throw new Error(
            'Administrator password must contain at least 12 characters and no more than 72 bytes.'
        );
    }

    // Hash the administrator password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create the administrator account
    await User.create({
        name,
        email,
        password: hashedPassword,
        role: 'admin'
    });

    console.log('Administrator account created successfully.');
}

module.exports = { createAdmin };