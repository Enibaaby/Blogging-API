const User = require('../models/User.js');
const { StatusCodes } = require('http-status-codes'); // Import status codes

//Function to register a new user
const register = async (req, res) => {
    const { first_name, last_name, email, password } = req.body;

    // Validate user input
    if (!first_name || !last_name || !email || !password) {
        return res.status(StatusCodes.BAD_REQUEST).json({ msg: 'Please provide all required fields' });
    }

    try {
        // Create new user
        const user = await User.create({ first_name, last_name, email, password });
        const token = user.createJWT();
        res.status(StatusCodes.CREATED).json({ 
            user: { 
                _id: user._id,
                email: user.email,
                first_name: user.first_name,
                last_name: user.last_name,
             },
             token,
        });
    } catch (error) {
        if (error.code === 11000) { // Duplicate key error code
            return res.status(StatusCodes.BAD_REQUEST).json({ msg: 'Email already registered' });
        }
        res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ msg: error.message });
    }
};


//Function to login a user
const login = async (req, res) => {
    const { email, password } = req.body;

    // Validate user input
    if (!email || !password) {
        return res.status(StatusCodes.BAD_REQUEST).json({ msg: 'Please provide email and password' });
    }

    try {
        // Check if user exists
        const user = await User.findOne({ email }).select('+password'); // explicitly select password field
        if (!user) {
            return res.status(StatusCodes.UNAUTHORIZED).json({ msg: 'Invalid Credentials' });
        }

        // Check if password is correct
        const isPasswordCorrect = await user.comparePassword(password);
        if (!isPasswordCorrect) {
            return res.status(StatusCodes.UNAUTHORIZED).json({ msg: 'Invalid Credentials' });
        }

        // If login is successful, return user info and token
        const token = user.createJWT();
        res.status(StatusCodes.OK).json({
            user: {
                email: user.email,
                first_name: user.first_name,
                last_name: user.last_name,
            },
            token,
        });
    } catch (error) {
        res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ msg: error.message });
    }
};

module.exports = { register, login };
