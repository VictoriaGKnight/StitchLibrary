const bcrypt = require('bcrypt');
const { sequelize, User } = require('../database/setup');
const { createAdmin } = require('../database/createAdmin');

describe('Administrator Initialization', () => {
    beforeEach(async () => {
        await sequelize.sync({ force: true });

        delete process.env.ADMIN_NAME;
        delete process.env.ADMIN_EMAIL;
        delete process.env.ADMIN_PASSWORD;
    });

    afterEach(() => {
        delete process.env.ADMIN_NAME;
        delete process.env.ADMIN_EMAIL;
        delete process.env.ADMIN_PASSWORD;
    });

    afterAll(async () => {
        await sequelize.close();
    });

    function configureAdmin() {
        process.env.ADMIN_NAME = 'Test Administrator';
        process.env.ADMIN_EMAIL = 'admin@example.com';
        process.env.ADMIN_PASSWORD = 'TestAdminPassword123!';
    }

    test('skips creation when credentials are not configured', async () => {
        await createAdmin();

        expect(await User.count()).toBe(0);
    });

    test('rejects incomplete administrator credentials', async () => {
        process.env.ADMIN_NAME = 'Test Administrator';

        await expect(createAdmin()).rejects.toThrow(
            'ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD must all be configured.'
        );
    });

    test('creates an administrator with the correct role', async () => {
        configureAdmin();

        await createAdmin();

        const admin = await User.findOne({
            where: { email: 'admin@example.com' }
        });

        expect(admin).not.toBeNull();
        expect(admin.name).toBe('Test Administrator');
        expect(admin.role).toBe('admin');
    });

    test('securely hashes the administrator password', async () => {
        configureAdmin();

        await createAdmin();

        const admin = await User.unscoped().findOne({
            where: { email: 'admin@example.com' }
        });

        expect(admin.password).not.toBe(
            process.env.ADMIN_PASSWORD
        );

        expect(
            await bcrypt.compare(
                process.env.ADMIN_PASSWORD,
                admin.password
            )
        ).toBe(true);
    });

    test('does not create duplicate administrator accounts', async () => {
        configureAdmin();

        await createAdmin();
        await createAdmin();

        expect(await User.count()).toBe(1);
    });

    test('does not overwrite an existing administrator password', async () => {
        configureAdmin();

        await createAdmin();

        const originalAdmin = await User.unscoped().findOne({
            where: { email: 'admin@example.com' }
        });

        process.env.ADMIN_PASSWORD = 'DifferentPassword123!';

        await createAdmin();

        const existingAdmin = await User.unscoped().findOne({
            where: { email: 'admin@example.com' }
        });

        expect(existingAdmin.password).toBe(
            originalAdmin.password
        );
    });

    test('does not promote an existing member to administrator', async () => {
        configureAdmin();

        await User.create({
            name: 'Existing Member',
            email: 'admin@example.com',
            password: await bcrypt.hash('TestPassword123!', 4),
            role: 'member'
        });

        await expect(createAdmin()).rejects.toThrow(
            'The configured administrator email belongs to a non-admin account.'
        );

        const user = await User.findOne({
            where: { email: 'admin@example.com' }
        });

        expect(user.role).toBe('member');
    });

    test('rejects administrator passwords shorter than 12 characters', async () => {
        configureAdmin();

        process.env.ADMIN_PASSWORD = 'short';

        await expect(createAdmin()).rejects.toThrow(
            'Administrator password must contain at least 12 characters and no more than 72 bytes.'
        );
    });

    test('rejects administrator passwords exceeding 72 bytes', async () => {
        configureAdmin();

        process.env.ADMIN_PASSWORD = 'a'.repeat(73);

        await expect(createAdmin()).rejects.toThrow(
            'Administrator password must contain at least 12 characters and no more than 72 bytes.'
        );
    });

    test('normalizes administrator email and name', async () => {
        configureAdmin();

        process.env.ADMIN_EMAIL = '  ADMIN@EXAMPLE.COM  ';
        process.env.ADMIN_NAME = '  Test Administrator  ';

        await createAdmin();

        const admin = await User.findOne({
            where: { email: 'admin@example.com' }
        });

        expect(admin).not.toBeNull();
        expect(admin.name).toBe('Test Administrator');
    });
});