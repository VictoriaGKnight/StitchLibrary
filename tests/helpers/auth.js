const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { randomUUID } = require('crypto');
const { User } = require('../../database/setup');

// Use a separate JWT secret for automated testing
process.env.JWT_SECRET = 'stitchlibrary-automated-testing-secret';

// Create a test user and generate an authentication token
async function createTestUser(overrides = {}) {
    const hashedPassword = await bcrypt.hash('TestPassword123!', 4);

    const user = await User.create({
        name: 'Test Member',
        email: 'test@example.com',
        role: 'member',
        ...overrides,
        password: hashedPassword
    });

    const token = jwt.sign(
        {
            id: user.id,
            role: user.role
        },
        process.env.JWT_SECRET,
        {
            algorithm: 'HS256',
            expiresIn: '1h',
            jwtid: randomUUID()
        }
    );

    return {
        user,
        token,
        authorization: `Bearer ${token}`
    };
}

module.exports = {
    createTestUser
};