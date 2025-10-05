const mongoose = require('mongoose');
const { calculateReadingTime } = require('../utils/helpers.js');

const BlogSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Blog title is required'],
        unique: true, // Blog titles must be unique
        trim: true,
        maxlength: [100, 'Title cannot be more than 100 characters'],
    },
    description: {
        type: String,
        trim: true,
        maxlength: [500, 'Description cannot be more than 500 characters'],
    },
    author: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User', // Reference to User model
        required: true,
    },
    state: {
        type: String,
        enum: ['draft', 'published'], // Blog can be either draft or published
        default: 'draft',
    },
    read_count: {
        type: Number,
        default: 0,
    },
    reading_time: {
        type: Number, // in minutes
        default: 0,
    },
    tags: {
        type: [String], // Array of strings for tags
        default: [],
    },
    body: {
        type: String,
        required: [true, 'Blog body is required'],
    },
}, { timestamps: true });

// Pre-save hook to calculate reading_time before saving
BlogSchema.pre('save', function (next) {
    if (this.isModified('body')) { // only recalculate if body is modified
        this.reading_time = calculateReadingTime(this.body);
    }
    next();
});


module.exports = mongoose.model('Blog', BlogSchema);