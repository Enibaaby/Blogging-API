const Blog = require('../models/Blog.js');
const { StatusCodes } = require('http-status-codes');
const user = require('../models/User.js');


const getAllBlogs = async (req, res) => {
    const {search, author, tags, sort, page = 1, limit = 20} = req.query;
    const queryObj = { state: 'published' }; // only fetch published blogs by default


    // Search functionality
    if (search) {
        queryObj.$or = [
            { title: { $regex: search, $options: 'i' } }, // case-insensitive search in title
            { description: { $regex: search, $options: 'i' } }, // case-insensitive search in description
            { body: { $regex: search, $options: 'i' } }, // case-insensitive search in body
        ];
    }

    // Author filtering
    if (author) {
        const matchingUsers = await user.find({
            $or: [
                { first_name: { $regex: author, $options: 'i' } },
                { last_name: { $regex: author, $options: 'i' } },
            ]
        }).select('_id'); // get only user IDs

        if (matchingUsers.length > 0) {
            const authorIds = matchingUsers.map(user => user._id);
            queryObj.author = { $in: authorIds };
        } 
    }

    // Tags filtering
    if (tags) {
        queryObj.tags = { $in: tags.split(',') };
    }

    let result = Blog.find(queryObj).populate('author', 'first_name last_name email'); //populate author details

    // Sorting functionality
    if (sort) {
        const sortList = sort.split(',').join(' ');
        result = result.sort(sortList);
    } else {
        result = result.sort('-createdAt'); // default sort by newest first
    }

    // Pagination functionality
    const skip = (page - 1) * limit;
    result = result.skip(skip).limit(Number(limit));

    const blogs = await result;

    const totalBlogs = await Blog.countDocuments(queryObj);
    const numOfPages = Math.ceil(totalBlogs / limit);

    res.status(StatusCodes.OK).json({ blogs, totalBlogs, numOfPages });
};

//Get a single published blog and update its read count 
const getSingleBlog = async (req, res) => {
    const { id: blogId } = req.params;

    try {
        //for testing bug issue
        console.log('AUTH_HEADER:', req.headers.Authorization);
        console.log('REQ_USER:', req.user);

        const blog = await Blog.findById(blogId).populate('author', 'first_name last_name email');

        if (!blog) {
            return res.status(StatusCodes.NOT_FOUND).json({ msg: `No item found with id : ${blogId}` });
        }

        //only allow access to published blogs for authenticated users
        //or if the user is the author of the blog (even if it's a draft)
        const authorId = blog.author._id ? blog.author._id.toString() : blog.author.toString();
        const reqUserId = req.user?.userId ? req.user.userId.toString() : null;
        console.log('DEBUG GETSINGLEBLOG:', {
            blogId,
            blogState: blog.state,
            author: blog.author._id.toString(),
            reqUser: req.user,
        });
       if (blog.state === 'draft') {
        //if (!req.user || req.user.userId !== authorId) 
        if (!reqUserId || reqUserId !== authorId){
            return res.status(StatusCodes.FORBIDDEN).json({ msg: 'This blog is a draft and cannot be accessed publicly' });
        }
     }


        // Increment read count only for published blogs 
        if (blog.state === 'published') {
            blog.read_count = (blog.read_count || 0) + 1;
            await blog.save(); // save the updated read count
        }


        res.status(StatusCodes.OK).json({ blog });

    } catch (error) {
        // Handle invalid blogId format
        if (error.name === 'CastError') {
            return res.status(StatusCodes.BAD_REQUEST).json({ msg: `Invalid blog ID: ${blogId}` });

        }
        console.error('ERROR IN GETSINGLEBLOG:', error);
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ msg: error.message });
    }
};


// Logged-in User Blog Managgement

//Create a new blog(defaults to draft state)
const createBlog = async (req, res) => {
    console.log ('Request body:', req.body);
    const { title, description, tags, body, state } = req.body;
    const { userId } = req.user; // get userId from authenticatedUser middleware

    // Validate required fields
    if (!title || !body) {
        return res.status(StatusCodes.BAD_REQUEST).json({ msg: 'Please provide blog title and body' });
    }

    try {
        const blog = await Blog.create({
            title,
            description,
            tags: tags ? tags.split(',') : [], // split comma-separated tags into array
            body,
            author: userId,
            state: 'draft', // new blogs default to draft state
        });

        res.status(StatusCodes.CREATED).json({ blog });
    } catch (error) {
        if (error.code === 11000) { // Duplicate key error code
            return res.status(StatusCodes.BAD_REQUEST).json({ msg: 'Blog title must be unique' });
        }
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ msg: error.message });
    }
};

//Get all blogs of the logged-in user (drafts and published )
const getUserBlogs = async (req, res) => {
    const { userId } = req.user; // get userId from authenticatedUser middleware
    const { state, page = 1, limit = 20, sort } = req.query;

    const queryObj = { author: userId }; // fetch blogs of the logged-in user

    if (state && ['draft', 'published'].includes(state)) {
        queryObj.state = state;
    }

    let result = Blog.find(queryObj)

    // Sorting functionality (can sort by read_count, reading_time, createdAt)
    if (sort) {
        const sortList = sort.split(',').join(' ');
        result = result.sort(sortList);
    } else {
        result = result.sort('-createdAt'); // default sort by newest first
    }

    // Pagination functionality
    const skip = (page - 1) * limit;
    result = result.skip(skip).limit(Number(limit));

    const blogs = await result;

    const totalBlogs = await Blog.countDocuments(queryObj);
    const numOfPages = Math.ceil(totalBlogs / limit);

    res.status(StatusCodes.OK).json({ blogs, totalBlogs, numOfPages });
};


// Update a blog (only by owner)
const updateBlog = async (req, res) => {
    const { id: blogId } = req.params;  
    const { title, description, tags, body, state } = req.body;
    const { blog } = req; // blog object attached by authorizeBlogOwner middleware

    
    // Ensure state can only be 'draft' or 'published' if provided
    if (state && !['draft', 'published'].includes(state)) {
        return res.status(StatusCodes.BAD_REQUEST).json({ msg: "State must be either 'draft' or 'published'" });
    }

    // Update fields (only allowed fields)
    blog.title = title || blog.title;
    blog.description = description === '' ? '' : description || blog.description; //allow empty description
    blog.tags = tags ? tags.split(',') : blog.tags;
    blog.body = body || blog.body;

    if (blog.state === 'draft') {
        blog.state = 'published'; // allow state change from draft to published
    } 


    try {
        await blog.save(); // save the updated blog
        res.status(StatusCodes.OK).json({ blog });
    } catch (error) {
        if (error.code === 11000) { // Duplicate key error code
            return res.status(StatusCodes.BAD_REQUEST).json({ msg: 'Blog title must be unique' });
        }
        res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ msg: error.message });
    }
};

// Delete a blog (only by owner)
const deleteBlog = async (req, res) => {
    const { id: blogId } = req.params;  // blog ID from request parameters
    const { blog } = req; // blog object attached by authorizeBlogOwner middleware

    try {
        await blog.deleteOne(); // delete the blog
        res.status(StatusCodes.OK).json({ msg: 'Blog deleted successfully' });
    } catch (error) {
        res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ msg: error.message });
    }
};





module.exports = { getAllBlogs, getUserBlogs, getSingleBlog, createBlog, updateBlog, deleteBlog };