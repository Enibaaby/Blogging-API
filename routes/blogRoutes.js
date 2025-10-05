const express = require('express');
const router = express.Router();

const { 
    getAllBlogs, 
    getSingleBlog, 
    createBlog, 
    updateBlog, 
    deleteBlog, 
    getUserBlogs,
} = require('../controllers/blogController.js');

const authenticateUser = require('../middleware/auth.js');
const authorizeBlogOwner = require('../middleware/authorize.js');
const optionalAuth = require('../middleware/optionalAuth.js');

// Public route to get all blogs
router.route('/').get(getAllBlogs); // No authentication required o view all blogs
router.route('/:id').get(optionalAuth, getSingleBlog); // No authentication required to view a single blog

// Authenticated routes for getting,creating, updating, and deleting blogs
router.route('/me').get(authenticateUser, getUserBlogs); // Get blogs of logged-in user
router.route('/').post(authenticateUser, createBlog); // Create a new blog (defaults to draft state)
router.route('/:id').patch(authenticateUser, authorizeBlogOwner, updateBlog); // Update a blog (only by the author)
router.route('/:id').delete(authenticateUser, authorizeBlogOwner, deleteBlog); // Delete a blog (only by the author)

module.exports = router;