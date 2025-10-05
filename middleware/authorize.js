const Blog = require('../models/Blog.js');

const authorizeBlogOwner = async (req, res, next) => {
    try {
        const { id: blogId } = req.params; // get blog ID from URL params
        const { userId } = req.user; // get user ID from authenticatedUser middleware

        // Fetch the blog post from the database
        const blog = await Blog.findById(blogId);

        // Check if the blog exists
        if (!blog) {
            return res.status(404).json({ msg: `No blog with id: ${blogId}` });
        }

        // Check if logged-in user is the author of the blog
        if (blog.author.toString() !== userId) {
            return res.status(403).json({ msg: 'You are not authorized to perform this action' });
        }


        req.blog = blog; // attach blog object to request for further use

        // If all checks pass, proceed to the next middleware
        next();

    } catch (error) {
        // if there's an error, respond with 500
        console.error(error);
        res.status(500).json({ msg: 'Something went wrong, please try again later' });
    }
};

module.exports = authorizeBlogOwner;
