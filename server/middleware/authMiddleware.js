const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      // Get token from header
      token = req.headers.authorization.split(' ')[1];

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      if (decoded.id) {
        // Standard caregiver/admin token flow
        const user = await User.findById(decoded.id).select('-password');

        if (!user) {
          return res
            .status(401)
            .json({message: 'Not authorized, user not found'});
        }

        req.user = user;
      } else if (decoded.elderId) {
        // Elder tokens only carry elder context
        req.user = {
          id: decoded.elderId,
          elderId: decoded.elderId,
          role: decoded.role || 'elder',
        };
      } else {
        return res
          .status(401)
          .json({message: 'Not authorized, invalid token payload'});
      }

      next();
    } catch (error) {
      console.error(error);
      return res.status(401).json({message: 'Not authorized, token failed'});
    }
  }

  if (!token) {
    return res.status(401).json({message: 'Not authorized, no token'});
  }
};

// Middleware to check if user is a caregiver
const caregiverOnly = (req, res, next) => {
  if (req.user && req.user.role === 'caregiver') {
    next();
  } else {
    res.status(403).json({message: 'Access denied. Caregiver role required.'});
  }
};

// Middleware to check if user is an elder
const elderOnly = (req, res, next) => {
  if (req.user && req.user.role === 'elder') {
    next();
  } else {
    res.status(403).json({message: 'Access denied. Elder role required.'});
  }
};

module.exports = {protect, caregiverOnly, elderOnly};
