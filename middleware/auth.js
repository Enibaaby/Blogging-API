const jwt = require('jsonwebtoken');
const User = require('../models/User.js');

const authenticateUser = async (req, res, next) => {
    // Check for token in headers
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer')) {
        return res.status(401).json({ msg: 'Authentication invalid' });
    }

    const token = authHeader.split(' ')[1];

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        req.user = { userId: payload.userId, email: payload.email };
        next();
    } catch (error) {
        return res.status(401).json({ msg: 'Authentication invalid' });
    }
};

module.exports = authenticateUser;
