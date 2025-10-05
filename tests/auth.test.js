
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server'); // Our Express app instance
const User = require('../models/User');

// Connect to a test database before all tests
beforeAll(async () => {
    // For a real test setup, you'd use a dedicated test database URI.
    // For simplicity, we'll use the main DB or mock DB functions.
    // If you configured MONGO_TEST_URI in .env, you'd use it here.
    if (mongoose.connection.readyState === 0) { // Check if not already connected
        await mongoose.connect(process.env.MONGO_URI);
    }
});

// Clear the database after each test
afterEach(async () => {
    await User.deleteMany({});
}, 60000); // Increase timeout for database operations

// Close the database connection after all tests
afterAll(async () => {
    await mongoose.connection.close();
});

describe('Auth API', () => {
    it('should register a new user', async () => {
        const res = await request(app)
            .post('/api/v1/auth/register')
            .send({
                first_name: 'Test',
                last_name: 'User',
                email: 'testuser@example.com',
                password: 'password123',
            });
        expect(res.statusCode).toEqual(201);
        expect(res.body).toHaveProperty('token');
        expect(res.body.user.email).toEqual('testuser@example.com');
    });

    it('should not register a user with missing fields', async () => {
        const res = await request(app)
            .post('/api/v1/auth/register')
            .send({
                first_name: 'Test',
                email: 'testuser@example.com',
                password: 'password123',
            });
        expect(res.statusCode).toEqual(400);
        expect(res.body.msg).toEqual('Please provide all required fields');
    });

    it('should not register a user with an existing email', async () => {
        // Register first user
        await request(app)
            .post('/api/v1/auth/register')
            .send({
                first_name: 'Test',
                last_name: 'User',
                email: 'duplicate@example.com',
                password: 'password123',
            });

        // Try to register again with same email
        const res = await request(app)
            .post('/api/v1/auth/register')
            .send({
                first_name: 'Another',
                last_name: 'User',
                email: 'duplicate@example.com',
                password: 'anotherpassword',
            });
        expect(res.statusCode).toEqual(400);
        expect(res.body.msg).toEqual('Email already registered');
    });

    it('should login an existing user', async () => {
        // Register a user first
        await request(app)
            .post('/api/v1/auth/register')
            .send({
                first_name: 'Login',
                last_name: 'User',
                email: 'loginuser@example.com',
                password: 'password123',
            });

        // Then try to log in
        const res = await request(app)
            .post('/api/v1/auth/login')
            .send({
                email: 'loginuser@example.com',
                password: 'password123',
            });
        expect(res.statusCode).toEqual(200);
        expect(res.body).toHaveProperty('token');
        expect(res.body.user.email).toEqual('loginuser@example.com');
    });

    it('should not login with invalid credentials', async () => {
        // Register a user
        await request(app)
            .post('/api/v1/auth/register')
            .send({
                first_name: 'Wrong',
                last_name: 'Pass',
                email: 'wrongpass@example.com',
                password: 'correctpassword',
            });

        // Try to login with wrong password
        const res = await request(app)
            .post('/api/v1/auth/login')
            .send({
                email: 'wrongpass@example.com',
                password: 'wrongpassword', // Incorrect password
            });
        expect(res.statusCode).toEqual(401);
        expect(res.body.msg).toEqual('Invalid Credentials');

        // Try to login with non-existent email
        const res2 = await request(app)
            .post('/api/v1/auth/login')
            .send({
                email: 'nonexistent@example.com',
                password: 'anypassword',
            });
        expect(res2.statusCode).toEqual(401);
        expect(res2.body.msg).toEqual('Invalid Credentials');
    });
});