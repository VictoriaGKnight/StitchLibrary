const request = require('supertest');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { randomUUID } = require('crypto');
const app = require('../server');
const {
    sequelize,
    User,
    RevokedToken
} = require('../database/setup');
const { createTestUser } = require('./helpers/auth');

// Reset the test database before each test
beforeEach(async () => {
    await sequelize.sync({ force: true });
});

// Close the database connection after all tests
afterAll(async () => {
    await sequelize.close();
});

describe('POST /api/register', () => {

    test('should successfully register a new user', async () => {
        const response = await request(app)
            .post('/api/register')
            .send({
                name: 'New Member',
                email: 'new@example.com',
                password: 'TestPassword123!'
            });

        expect(response.status).toBe(201);
        expect(response.body.message).toBe(
            'User registered successfully.'
        );
        expect(response.body.user.name).toBe('New Member');
        expect(response.body.user.email).toBe('new@example.com');
        expect(response.body.user.role).toBe('member');
        expect(response.body.user).not.toHaveProperty('password');

        const user = await User.findOne({
            where: { email: 'new@example.com' }
        });

        expect(user).not.toBeNull();
    });

    test('should securely hash the user password', async () => {
        const password = 'TestPassword123!';

        await request(app)
            .post('/api/register')
            .send({
                name: 'New Member',
                email: 'new@example.com',
                password
            });

        const user = await User.unscoped().findOne({
            where: { email: 'new@example.com' }
        });

        expect(user).not.toBeNull();
        expect(user.password).not.toBe(password);

        const validPassword = await bcrypt.compare(
            password,
            user.password
        );

        expect(validPassword).toBe(true);
    });

    test('should reject duplicate email addresses', async () => {
        await createTestUser({
            email: 'existing@example.com'
        });

        const response = await request(app)
            .post('/api/register')
            .send({
                name: 'Duplicate Member',
                email: 'existing@example.com',
                password: 'TestPassword123!'
            });

        expect(response.status).toBe(409);
        expect(response.body.error).toBe(
            'An account with this email already exists.'
        );
    });

    test('should reject registration with missing required fields', async () => {
        const response = await request(app)
            .post('/api/register')
            .send({
                name: 'New Member',
                password: 'TestPassword123!'
            });

        expect(response.status).toBe(400);
        expect(response.body).toHaveProperty('error');
    });

    test('should reject invalid email addresses', async () => {
        const response = await request(app)
            .post('/api/register')
            .send({
                name: 'New Member',
                email: 'invalid-email',
                password: 'TestPassword123!'
            });

        expect(response.status).toBe(400);
        expect(response.body).toHaveProperty('error');
    });

    test('should reject passwords shorter than eight characters', async () => {
        const response = await request(app)
            .post('/api/register')
            .send({
                name: 'New Member',
                email: 'new@example.com',
                password: 'short'
            });

        expect(response.status).toBe(400);
        expect(response.body.error).toBe(
            'Password must be at least 8 characters long.'
        );
    });

    test('should reject passwords exceeding 72 bytes', async () => {
        const response = await request(app)
            .post('/api/register')
            .send({
                name: 'New Member',
                email: 'new@example.com',
                password: 'a'.repeat(73)
            });

        expect(response.status).toBe(400);
        expect(response.body.error).toBe(
            'Password must not exceed 72 bytes.'
        );
    });

    test('should prevent users from registering as administrators', async () => {
        const response = await request(app)
            .post('/api/register')
            .send({
                name: 'New Member',
                email: 'new@example.com',
                password: 'TestPassword123!',
                role: 'admin'
            });

        expect(response.status).toBe(201);
        expect(response.body.user.role).toBe('member');

        const user = await User.findOne({
            where: { email: 'new@example.com' }
        });

        expect(user.role).toBe('member');
    });

    test('should normalize email addresses and trim names', async () => {
        const response = await request(app)
            .post('/api/register')
            .send({
                name: '  New Member  ',
                email: '  NEW@EXAMPLE.COM  ',
                password: 'TestPassword123!'
            });

        expect(response.status).toBe(201);
        expect(response.body.user.name).toBe('New Member');
        expect(response.body.user.email).toBe('new@example.com');
    });

    test('should reject duplicate emails regardless of capitalization', async () => {
        await createTestUser({
            email: 'existing@example.com'
        });

        const response = await request(app)
            .post('/api/register')
            .send({
                name: 'Duplicate Member',
                email: 'EXISTING@EXAMPLE.COM',
                password: 'TestPassword123!'
            });

        expect(response.status).toBe(409);
    });
});

describe('POST /api/login', () => {

    test('should successfully log in a registered user', async () => {
        const { user } = await createTestUser();

        const response = await request(app)
            .post('/api/login')
            .send({
                email: 'test@example.com',
                password: 'TestPassword123!'
            });

        expect(response.status).toBe(200);
        expect(response.body.message).toBe('Login successful.');
        expect(response.body).toHaveProperty('token');
        expect(response.body.user.id).toBe(user.id);
        expect(response.body.user.email).toBe(user.email);
        expect(response.body.user.role).toBe('member');
        expect(response.body.user).not.toHaveProperty('password');
    });

    test('should generate a valid JWT containing user information', async () => {
        const { user } = await createTestUser();

        const response = await request(app)
            .post('/api/login')
            .send({
                email: 'test@example.com',
                password: 'TestPassword123!'
            });

        expect(response.status).toBe(200);

        const decoded = jwt.verify(
            response.body.token,
            process.env.JWT_SECRET,
            { algorithms: ['HS256'] }
        );

        expect(decoded.id).toBe(user.id);
        expect(decoded.role).toBe('member');
        expect(decoded).toHaveProperty('iat');
        expect(decoded).toHaveProperty('exp');
        expect(decoded).toHaveProperty('jti');
        expect(decoded.exp).toBeGreaterThan(decoded.iat);
        expect(decoded).not.toHaveProperty('password');
    });

    test('should generate a unique token for each login', async () => {
        await createTestUser();

        const credentials = {
            email: 'test@example.com',
            password: 'TestPassword123!'
        };

        const firstResponse = await request(app)
            .post('/api/login')
            .send(credentials);

        const secondResponse = await request(app)
            .post('/api/login')
            .send(credentials);

        expect(firstResponse.status).toBe(200);
        expect(secondResponse.status).toBe(200);
        expect(firstResponse.body.token).not.toBe(
            secondResponse.body.token
        );
    });

    test('should reject an incorrect password', async () => {
        await createTestUser();

        const response = await request(app)
            .post('/api/login')
            .send({
                email: 'test@example.com',
                password: 'IncorrectPassword!'
            });

        expect(response.status).toBe(401);
        expect(response.body.error).toBe(
            'Invalid email or password.'
        );
        expect(response.body).not.toHaveProperty('token');
    });

    test('should reject login for a nonexistent user', async () => {
        const response = await request(app)
            .post('/api/login')
            .send({
                email: 'nonexistent@example.com',
                password: 'TestPassword123!'
            });

        expect(response.status).toBe(401);
        expect(response.body.error).toBe(
            'Invalid email or password.'
        );
        expect(response.body).not.toHaveProperty('token');
    });

    test('should reject login with a missing email', async () => {
        const response = await request(app)
            .post('/api/login')
            .send({
                password: 'TestPassword123!'
            });

        expect(response.status).toBe(400);
        expect(response.body).toHaveProperty('error');
    });

    test('should reject login with a missing password', async () => {
        const response = await request(app)
            .post('/api/login')
            .send({
                email: 'test@example.com'
            });

        expect(response.status).toBe(400);
        expect(response.body).toHaveProperty('error');
    });

    test('should reject passwords exceeding 72 bytes', async () => {
        await createTestUser();

        const response = await request(app)
            .post('/api/login')
            .send({
                email: 'test@example.com',
                password: 'a'.repeat(73)
            });

        expect(response.status).toBe(400);
        expect(response.body).not.toHaveProperty('token');
    });

    test('should normalize email addresses during login', async () => {
        await createTestUser();

        const response = await request(app)
            .post('/api/login')
            .send({
                email: '  TEST@EXAMPLE.COM  ',
                password: 'TestPassword123!'
            });

        expect(response.status).toBe(200);
        expect(response.body.user.email).toBe(
            'test@example.com'
        );
    });

    test('should successfully log in an administrator', async () => {
        const { user } = await createTestUser({
            name: 'Test Administrator',
            email: 'admin@example.com',
            role: 'admin'
        });

        const response = await request(app)
            .post('/api/login')
            .send({
                email: 'admin@example.com',
                password: 'TestPassword123!'
            });

        expect(response.status).toBe(200);
        expect(response.body.user.role).toBe('admin');

        const decoded = jwt.verify(
            response.body.token,
            process.env.JWT_SECRET,
            { algorithms: ['HS256'] }
        );

        expect(decoded.id).toBe(user.id);
        expect(decoded.role).toBe('admin');
    });
});

describe('GET /api/profile', () => {

    test('should retrieve the authenticated user profile', async () => {
        const { user, authorization } = await createTestUser();

        const response = await request(app)
            .get('/api/profile')
            .set('Authorization', authorization);

        expect(response.status).toBe(200);
        expect(response.body.id).toBe(user.id);
        expect(response.body.name).toBe(user.name);
        expect(response.body.email).toBe(user.email);
        expect(response.body.role).toBe('member');
        expect(response.body).toHaveProperty('createdAt');
        expect(response.body).toHaveProperty('updatedAt');
        expect(response.body).not.toHaveProperty('password');
    });

    test('should reject requests without an authentication token', async () => {
        const response = await request(app)
            .get('/api/profile');

        expect(response.status).toBe(401);
        expect(response.body.error).toBe(
            'Authentication token is required.'
        );
    });

    test('should reject malformed authorization headers', async () => {
        const { token } = await createTestUser();

        const response = await request(app)
            .get('/api/profile')
            .set('Authorization', token);

        expect(response.status).toBe(401);
        expect(response.body.error).toBe(
            'Invalid authorization header format.'
        );
    });

    test('should reject invalid authentication tokens', async () => {
        const response = await request(app)
            .get('/api/profile')
            .set('Authorization', 'Bearer invalid-token');

        expect(response.status).toBe(401);
        expect(response.body.error).toBe(
            'Invalid authentication token.'
        );
    });

    test('should reject expired authentication tokens', async () => {
        const { user } = await createTestUser();

        const expiredToken = jwt.sign(
            {
                id: user.id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                algorithm: 'HS256',
                expiresIn: -1,
                jwtid: randomUUID()
            }
        );

        const response = await request(app)
            .get('/api/profile')
            .set('Authorization', `Bearer ${expiredToken}`);

        expect(response.status).toBe(401);
        expect(response.body.error).toBe(
            'Authentication token has expired.'
        );
    });

    test('should reject tokens signed with an incorrect secret', async () => {
        const { user } = await createTestUser();

        const invalidToken = jwt.sign(
            {
                id: user.id,
                role: user.role
            },
            'incorrect-testing-secret',
            {
                algorithm: 'HS256',
                expiresIn: '1h',
                jwtid: randomUUID()
            }
        );

        const response = await request(app)
            .get('/api/profile')
            .set('Authorization', `Bearer ${invalidToken}`);

        expect(response.status).toBe(401);
        expect(response.body.error).toBe(
            'Invalid authentication token.'
        );
    });

    test('should reject tokens missing required claims', async () => {
        const { user } = await createTestUser();

        const incompleteToken = jwt.sign(
            {
                id: user.id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                algorithm: 'HS256',
                expiresIn: '1h'
            }
        );

        const response = await request(app)
            .get('/api/profile')
            .set('Authorization', `Bearer ${incompleteToken}`);

        expect(response.status).toBe(401);
        expect(response.body.error).toBe(
            'Invalid authentication token.'
        );
    });

    test('should reject tokens belonging to deleted users', async () => {
        const { user, authorization } = await createTestUser();

        await user.destroy();

        const response = await request(app)
            .get('/api/profile')
            .set('Authorization', authorization);

        expect(response.status).toBe(401);
        expect(response.body.error).toBe(
            'User account no longer exists.'
        );
    });

    test('should return the current role stored in the database', async () => {
        const { user, authorization } = await createTestUser();

        await user.update({
            role: 'admin'
        });

        const response = await request(app)
            .get('/api/profile')
            .set('Authorization', authorization);

        expect(response.status).toBe(200);
        expect(response.body.role).toBe('admin');
    });
});

describe('POST /api/logout', () => {

    test('should successfully log out an authenticated user', async () => {
        const { authorization } = await createTestUser();

        const response = await request(app)
            .post('/api/logout')
            .set('Authorization', authorization);

        expect(response.status).toBe(200);
        expect(response.body.message).toBe(
            'Logout successful.'
        );
    });

    test('should store revoked tokens in the database', async () => {
        const { token, authorization } = await createTestUser();

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ['HS256'] }
        );

        const response = await request(app)
            .post('/api/logout')
            .set('Authorization', authorization);

        expect(response.status).toBe(200);

        const revokedToken = await RevokedToken.findByPk(
            decoded.jti
        );

        expect(revokedToken).not.toBeNull();
        expect(revokedToken.jti).toBe(decoded.jti);
        expect(revokedToken.expiresAt.getTime()).toBe(
            decoded.exp * 1000
        );
    });

    test('should reject revoked tokens after logout', async () => {
        const { authorization } = await createTestUser();

        const logoutResponse = await request(app)
            .post('/api/logout')
            .set('Authorization', authorization);

        expect(logoutResponse.status).toBe(200);

        const profileResponse = await request(app)
            .get('/api/profile')
            .set('Authorization', authorization);

        expect(profileResponse.status).toBe(401);
        expect(profileResponse.body.error).toBe(
            'Authentication token has been revoked.'
        );
    });

    test('should reject repeated logout requests using a revoked token', async () => {
        const { authorization } = await createTestUser();

        const firstResponse = await request(app)
            .post('/api/logout')
            .set('Authorization', authorization);

        const secondResponse = await request(app)
            .post('/api/logout')
            .set('Authorization', authorization);

        expect(firstResponse.status).toBe(200);
        expect(secondResponse.status).toBe(401);
        expect(secondResponse.body.error).toBe(
            'Authentication token has been revoked.'
        );
    });

    test('should reject logout requests without authentication', async () => {
        const response = await request(app)
            .post('/api/logout');

        expect(response.status).toBe(401);
        expect(response.body.error).toBe(
            'Authentication token is required.'
        );
    });

    test('should allow users to log in again after logout', async () => {
        const { token, authorization } = await createTestUser();

        const logoutResponse = await request(app)
            .post('/api/logout')
            .set('Authorization', authorization);

        expect(logoutResponse.status).toBe(200);

        const loginResponse = await request(app)
            .post('/api/login')
            .send({
                email: 'test@example.com',
                password: 'TestPassword123!'
            });

        expect(loginResponse.status).toBe(200);
        expect(loginResponse.body.token).not.toBe(token);

        const profileResponse = await request(app)
            .get('/api/profile')
            .set(
                'Authorization',
                `Bearer ${loginResponse.body.token}`
            );

        expect(profileResponse.status).toBe(200);
    });

    test('should not revoke other active tokens belonging to the same user', async () => {
        const { authorization } = await createTestUser();

        const loginResponse = await request(app)
            .post('/api/login')
            .send({
                email: 'test@example.com',
                password: 'TestPassword123!'
            });

        expect(loginResponse.status).toBe(200);

        const secondAuthorization =
            `Bearer ${loginResponse.body.token}`;

        const logoutResponse = await request(app)
            .post('/api/logout')
            .set('Authorization', authorization);

        expect(logoutResponse.status).toBe(200);

        const firstProfileResponse = await request(app)
            .get('/api/profile')
            .set('Authorization', authorization);

        const secondProfileResponse = await request(app)
            .get('/api/profile')
            .set('Authorization', secondAuthorization);

        expect(firstProfileResponse.status).toBe(401);
        expect(secondProfileResponse.status).toBe(200);
    });
});