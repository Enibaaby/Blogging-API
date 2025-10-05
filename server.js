
require('dotenv').config(); // Load environment variables from .env
const express = require('express');
const app = express();
const connectDB = require('./config/db.js'); // Database connection
const cors = require('cors');

// Middleware
app.use(express.json()); // Enable parsing of JSON request bodies
app.use(cors()); // Enable CORS for all routes

// Routes
const authRoutes = require('./routes/authRoutes');
const blogRoutes = require('./routes/blogRoutes');

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/blogs', blogRoutes);

// Basic Home Route
app.get('/', (req, res) => {
    res.send('<h1>Blogging API</h1><p>Welcome to the Blogging API. Refer to the documentation for endpoints.</p>');
});

/**  Error Handling Middleware for routes/controllers 
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).send('Something broke!');
}); */

const errorHandlerMiddleware = require('./middleware/errorHandler.js');
const notFoundMiddleware = require('./middleware/notFound.js');

app.use(notFoundMiddleware);
app.use(errorHandlerMiddleware);



// Server Start
const port = process.env.PORT || 5000;

const start = async () => {
    try {
        await connectDB(); // Connect to the database
        server = app.listen(port, () =>
            console.log(`Server is listening on port ${port}...`)
        );
    } catch (error) {
        console.log(error);
        process.exit(1);
    }
};

if (require.main === module) {
    start();
}
module.exports = app; // Export app for testing