//tests/blog.test.js
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server'); // Our Express app instance
const User = require('../models/User');
const Blog = require('../models/Blog');

let testUserToken;
let testUserId;
let testDraftBlogId; // Renamed for clarity
let testPublishedBlogId; // Renamed for clarity
let anotherUserToken;
let anotherUserId;
let specificPublishedBlogForSortingId;
let specificShortPublishedBlogForReadingTimeId;
//let blogToDeleteId;

// Connect to a test database and set up initial data
beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
        // Use a test database for better isolation
        process.env.MONGO_URI = process.env.MONGO_TEST_URI || 'mongodb+srv://enibaby:becky@cluster0.srjjyaj.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0';
        await mongoose.connect(process.env.MONGO_URI);
    }

    // Clear existing data
    await User.deleteMany({}); // Clear users from previous runs
    await Blog.deleteMany({}); // Clear blogs from previous runs

    // Register a test user
    const userRes = await request(app)
        .post('/api/v1/auth/register')
        .send({
            first_name: 'Test',
            last_name: 'Writer',
            email: 'testwriter@example.com',
            password: 'password123',
        });
    testUserToken = userRes.body.token;
    testUserId = userRes.body.user._id; // Now _id is returned

    // Register another test user
    const anotherUserRes = await request(app)
        .post('/api/v1/auth/register')
        .send({
            first_name: 'Another',
            last_name: 'Reader',
            email: 'another@example.com',
            password: 'password123',
        });
    anotherUserToken = anotherUserRes.body.token;
    anotherUserId = anotherUserRes.body.user._id;

    // --- Create Blogs for Various Tests ---

    // 1. A blog that *stays* in draft state for specific tests
    const draftBlogRes = await request(app)
        .post('/api/v1/blogs')
        .set('Authorization', `Bearer ${testUserToken}`)
        .send({
            title: 'My Permanent Draft Blog',
            description: 'This blog is intended to always be a draft for testing.',
            tags: 'draft,private',
            body: 'This is a draft body.',
        });
    testDraftBlogId = draftBlogRes.body.blog._id;

    await Blog.findByIdAndUpdate(testDraftBlogId, { state: 'draft' }); // Ensure it remains draft


    // 2. A blog that gets published for general public access tests
    const publishedBlogRes = await request(app)
        .post('/api/v1/blogs')
        .set('Authorization', `Bearer ${testUserToken}`)
        .send({
            title: 'My Permanent Published Blog',
            description: 'This blog is for general public access and read count tests.',
            tags: 'public,published',
            body: 'This is the main body of my published test blog. It has some words for reading time calculation.',
        });
    testPublishedBlogId = publishedBlogRes.body.blog._id;
    await request(app) // Publish it
        .patch(`/api/v1/blogs/${testPublishedBlogId}`)
        .set('Authorization', `Bearer ${testUserToken}`)
        .send({ state: 'published' });

    // 3. Another published blog for sorting tests (longer body for reading time)
    const longBodyBlogRes = await request(app)
        .post('/api/v1/blogs')
        .set('Authorization', `Bearer ${testUserToken}`)
        .send({
            title: 'Long Body Published Blog for Reading Time',
            description: 'A blog with a very long body.',
            tags: 'readingtime,sort',
            body: 'This is a very long text to ensure a high reading time. Many words are here. This is a very long text to ensure a high reading time. Many words are here. This is a very long text to ensure a high reading time. Many words are here. This is a very long text to ensure a high reading time. Many words are here. This is a very long text to ensure a high reading time. Many words are here. More words to make it even longer. One more paragraph here. And another one. This should ensure a higher reading time compared to others.',
        });
    specificPublishedBlogForSortingId = longBodyBlogRes.body.blog._id;
    await request(app)
        .patch(`/api/v1/blogs/${specificPublishedBlogForSortingId}`)
        .set('Authorization', `Bearer ${testUserToken}`)
        .send({ state: 'published' });

    // 4. Another published blog for sorting tests (shorter body for reading time)
    const shortBodyBlogRes = await request(app)
        .post('/api/v1/blogs')
        .set('Authorization', `Bearer ${testUserToken}`)
        .send({
            title: 'Short Body Published Blog for Reading Time',
            description: 'A blog with a very short body.',
            tags: 'readingtime,sort,short',
            body: 'Short text.',
        });

    specificShortPublishedBlogForReadingTimeId = shortBodyBlogRes.body.blog._id;
    await request(app)
        .patch(`/api/v1/blogs/${specificShortPublishedBlogForReadingTimeId}`)
        .set('Authorization', `Bearer ${testUserToken}`)
        .send({ state: 'published' });

}, 60000);

// Clear users and blogs after all tests
afterAll(async () => {
    await User.deleteMany({});
    await Blog.deleteMany({});
    await mongoose.connection.close();
});

describe('Blog API - Authenticated User Actions', () => {
    // ... (Your existing tests here, adjust `testBlogId` to `testDraftBlogId` or `testPublishedBlogId` where appropriate)

    it('should create a new blog as draft', async () => {
        const tempBlogRes = await request(app)
            .post('/api/v1/blogs')
            .set('Authorization', `Bearer ${testUserToken}`)
            .send({
                title: 'Temporary Draft to Publish',
                description: 'This blog will be published later.',
                tags: 'temp,draft',
                body: 'Temp body.',
            });
        const tempBlogId = tempBlogRes.body.blog._id;

        const res = await request(app)
            .patch(`/api/v1/blogs/${tempBlogId}`)
            .set('Authorization', `Bearer ${testUserToken}`)
            .send({
                title: 'A New Blog Post',
                description: 'Description of the new blog.',
                tags: 'new,post',
            });
        expect(res.statusCode).toEqual(200);
        expect(res.body.blog.state).toEqual('published');
    });

    // ... other authenticated tests

    it('should update an existing blog by its owner', async () => {
        // Use testDraftBlogId for this
        const res = await request(app)
            .patch(`/api/v1/blogs/${testDraftBlogId}`)
            .set('Authorization', `Bearer ${testUserToken}`)
            .send({
                title: 'Updated Draft Blog Title',
                state: 'published',
                tags: 'updated,tags,test',
            });
        expect(res.statusCode).toEqual(200);
        expect(res.body.blog.title).toEqual('Updated Draft Blog Title');
        expect(res.body.blog.state).toEqual('published');
        expect(res.body.blog.tags).toEqual(['updated', 'tags', 'test']);
    });

    it('should not update a blog by a non-owner', async () => {
        // Attempt to update testDraftBlogId with another user's token
        const res = await request(app)
            .patch(`/api/v1/blogs/${testDraftBlogId}`)
            .set('Authorization', `Bearer ${anotherUserToken}`) // Another user's token
            .send({ title: 'Attempted malicious update' });
        expect(res.statusCode).toEqual(403);
        expect(res.body.msg).toEqual('You are not authorized to perform this action');
    });

    it('should delete a blog by its owner', async () => {
        // Create a new blog to delete
        const blogToDeleteRes = await request(app)
            .post('/api/v1/blogs')
            .set('Authorization', `Bearer ${testUserToken}`)
            .send({
                title: 'Blog to be deleted',
                body: 'This blog will be deleted.',
            });
        const blogToDeleteId = blogToDeleteRes.body.blog._id;

        const res = await request(app)
            .delete(`/api/v1/blogs/${blogToDeleteId}`)
            .set('Authorization', `Bearer ${testUserToken}`);
        expect(res.statusCode).toEqual(200);
        expect(res.body.msg).toEqual('Blog deleted successfully');

        // Verify it's gone
        const verifyRes = await request(app).get(`/api/v1/blogs/${blogToDeleteId}`);
        expect(verifyRes.statusCode).toEqual(404);
    });

    it('should not delete a blog by a non-owner', async () => {
        // Attempt to delete testDraftBlogId with another user's token
        const res = await request(app)
            .delete(`/api/v1/blogs/${testDraftBlogId}`)
            .set('Authorization', `Bearer ${anotherUserToken}`);
        expect(res.statusCode).toEqual(403);
        expect(res.body.msg).toEqual('You are not authorized to perform this action');
    });

});

describe('Blog API - Public/General Access', () => {
    it('should get a list of published blogs', async () => {
        const res = await request(app).get('/api/v1/blogs');
        expect(res.statusCode).toEqual(200);
        expect(res.body.blogs.length).toBeGreaterThan(0);
        expect(res.body.blogs.every(blog => blog.state === 'published')).toBeTruthy();
        expect(res.body.blogs[0]).toHaveProperty('author');
        expect(res.body.blogs[0].author).toHaveProperty('first_name');
    });

    it('should get a single published blog and increment read_count', async () => {
        // Use the permanently published blog
        const publishedBlog = await Blog.findById(testPublishedBlogId);
        const initialReadCount = publishedBlog.read_count;

        const res = await request(app).get(`/api/v1/blogs/${testPublishedBlogId}`);
        expect(res.statusCode).toEqual(200);
        expect(res.body.blog.title).toEqual('My Permanent Published Blog');
        expect(res.body.blog.read_count).toEqual(initialReadCount + 1);
        expect(res.body.blog.author).toHaveProperty('email');
    });

    it('should not get a draft blog publicly', async () => {
        // Use the permanently draft blog
        const res = await request(app).get(`/api/v1/blogs/${testDraftBlogId}`) //.unset('Authorization');
        expect(res.statusCode).toEqual(403);
        expect(res.body.msg).toEqual('This blog is a draft and cannot be accessed publicly');
    });

    it('should get a draft blog if accessed by its author', async () => {
        // This test creates its own draft, so no change needed.
        const newDraftBlogRes = await request(app)
            .post('/api/v1/blogs')
            .set('Authorization', `Bearer ${testUserToken}`)
            .send({
                title: 'Author accessed draft',
                body: 'This draft is for author access testing.',
            });
        const newDraftBlogId = newDraftBlogRes.body.blog._id;

        const res = await request(app)
            .get(`/api/v1/blogs/${newDraftBlogId}`)
            .set('Authorization', `Bearer ${testUserToken}`);
        expect(res.statusCode).toEqual(200);
        expect(res.body.blog.title).toEqual('Author accessed draft');
        expect(res.body.blog.state).toEqual('draft');
    });

    it('should return 404 for a non-existent blog ID', async () => {
        // Use an ID that looks valid but doesn't exist.
        // The error handler's CastError catch takes precedence for invalid formats.
        // Let's test both cases specifically.
        const invalidFormatId = '60b8d295f8e5f80015f8e5f8'; // Not a valid ObjectId format anymore
        const nonExistentValidId = new mongoose.Types.ObjectId().toString(); // Valid format, but doesn't exist

        const resInvalidFormat = await request(app).get(`/api/v1/blogs/${invalidFormatId}`);
        // `CastError` from Mongoose typically results in 400 or 500
        // Our errorHandler now handles CastError as 404.
        expect(resInvalidFormat.statusCode).toEqual(404);
        expect(resInvalidFormat.body.msg).toEqual(`No item found with id : ${invalidFormatId}`);


        const resNonExistent = await request(app).get(`/api/v1/blogs/${nonExistentValidId}`);
        expect(resNonExistent.statusCode).toEqual(404);
        expect(resNonExistent.body.msg).toEqual(`No item found with id : ${nonExistentValidId}`);
    });

    it('should search published blogs by title', async () => {
        const res = await request(app).get('/api/v1/blogs?search=Permanent Published');
        expect(res.statusCode).toEqual(200);
        expect(res.body.blogs.length).toBeGreaterThan(0);
        expect(res.body.blogs.some(blog => blog.title.includes('Permanent Published'))).toBeTruthy();
    });

    it('should search published blogs by author name', async () => {
        const res = await request(app).get('/api/v1/blogs?author=Test Writer');
        expect(res.statusCode).toEqual(200);
        expect(res.body.blogs.length).toBeGreaterThan(0);
        expect(res.body.blogs.every(blog => blog.author.first_name === 'Test' && blog.author.last_name === 'Writer')).toBeTruthy();
    });


    it('should search published blogs by tags', async () => {
        const res = await request(app).get('/api/v1/blogs?tags=public');
        expect(res.statusCode).toEqual(200);
        expect(res.body.blogs.length).toBeGreaterThan(0);
        expect(res.body.blogs.every(blog => blog.tags.includes('public'))).toBeTruthy();
    });

    it('should sort published blogs by read_count (descending)', async () => {
        // Manually increment read_count for one blog to ensure sorting
        await Blog.findByIdAndUpdate(testPublishedBlogId, { $inc: { read_count: 10 } });
        await Blog.findByIdAndUpdate(specificPublishedBlogForSortingId, { $inc: { read_count: 5 } });


        const res = await request(app).get('/api/v1/blogs?sort=-read_count'); // Descending order
        expect(res.statusCode).toEqual(200);
        expect(res.body.blogs.length).toBeGreaterThanOrEqual(2);
        expect(res.body.blogs[0].read_count).toBeGreaterThanOrEqual(res.body.blogs[1].read_count);
    });

    it('should sort published blogs by reading_time (ascending)', async () => {
        const res = await request(app).get('/api/v1/blogs?sort=reading_time'); // Ascending order
        expect(res.statusCode).toEqual(200);
        expect(res.body.blogs.length).toBeGreaterThanOrEqual(2);
        // Check if sorted correctly (shorter reading time first)
        expect(res.body.blogs[0].reading_time).toBeLessThanOrEqual(res.body.blogs[1].reading_time);
    });

    it('should paginate results for published blogs', async () => {
        const res = await request(app).get('/api/v1/blogs?page=1&limit=1');
        expect(res.statusCode).toEqual(200);
        expect(res.body.blogs.length).toEqual(1);
        expect(res.body.totalBlogs).toBeGreaterThanOrEqual(3); // At least the 3 published blogs
        expect(res.body.numOfPages).toBeGreaterThanOrEqual(3);

        const res2 = await request(app).get('/api/v1/blogs?page=2&limit=1');
        expect(res2.statusCode).toEqual(200);
        expect(res2.body.blogs.length).toEqual(1);
    });
});