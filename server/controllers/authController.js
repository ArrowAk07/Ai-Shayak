const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Elder = require('../models/Elder');

// Generate JWT Token
const generateToken = id => {
  return jwt.sign({id}, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE,
  });
};

const generateUniqueAccessCode = async () => {
  let code = null;
  let exists = true;

  while (exists) {
    code = Math.floor(100000 + Math.random() * 900000).toString();
    // Ensure we don't collide with an existing elder's code
    exists = await Elder.exists({accessCode: code});
  }

  return code;
};

// @desc    Register a new user (caregiver)
// @route   POST /api/auth/signup
// @access  Public
const signup = async (req, res) => {
  try {
    const {name, email, password, elderName, role} = req.body;

    // Check if user already exists
    const userExists = await User.findOne({email});
    if (userExists) {
      return res.status(400).json({message: 'User already exists'});
    }

    // --- FIX STARTS HERE ---
    // 1. Create user FIRST to get their ID
    const user = await User.create({
      name,
      email,
      password,
      role: role || 'caregiver',
      elderName,
      // elderId will be added in a moment
    });

    let elderId = null;
    let elderAccessCode = null;

    if (role === 'caregiver' && elderName) {
      elderAccessCode = await generateUniqueAccessCode();

      const elder = await Elder.create({
        name: elderName,
        caregiverId: user._id,
        accessCode: elderAccessCode,
      });

      elderId = elder._id;

      user.elderId = elderId;
      await user.save();
    }

    const token = generateToken(user._id);

    res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        elderName: user.elderName,
        elderId: user.elderId,
      },
      elderAccessCode,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({message: 'Server error', error: error.message});
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
  try {
    const {email, password} = req.body;

    // Check for user
    const user = await User.findOne({email}).select('+password');
    if (!user) {
      return res.status(401).json({message: 'Invalid credentials'});
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({message: 'Invalid credentials'});
    }

    // Generate token
    const token = generateToken(user._id);

    let elderAccessCode = null;

    if (user.role === 'caregiver' && user.elderId) {
      const elder = await Elder.findById(user.elderId);
      elderAccessCode = elder?.accessCode || null;
    }

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        elderName: user.elderName,
        elderId: user.elderId,
      },
      elderAccessCode,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({message: 'Server error', error: error.message});
  }
};

// @desc    Elder login using access code
// @route   POST /api/auth/elder-login
// @access  Public
const elderLogin = async (req, res) => {
  try {
    const {accessCode} = req.body;
    const normalizedCode = String(accessCode || '').trim();

    if (!normalizedCode) {
      return res.status(400).json({message: 'Access code is required'});
    }

    const elder = await Elder.findOne({accessCode: normalizedCode});

    if (!elder) {
      return res.status(401).json({message: 'Invalid access code'});
    }

    const token = jwt.sign(
      {elderId: elder._id.toString(), role: 'elder'},
      process.env.JWT_SECRET,
      {expiresIn: process.env.JWT_EXPIRE},
    );

    res.json({
      token,
      user: {
        role: 'elder',
        elderId: elder._id,
        elderName: elder.name,
        caregiverId: elder.caregiverId,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({message: 'Server error', error: error.message});
  }
};

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  try {
    if (req.user?.role === 'elder') {
      const elderId = req.user.elderId || req.user.id;
      const elder = await Elder.findById(elderId);

      if (!elder) {
        return res.status(404).json({message: 'Elder profile not found'});
      }

      return res.json({
        id: elder._id,
        role: 'elder',
        elderName: elder.name,
        elderId: elder._id,
        caregiverId: elder.caregiverId,
      });
    }

    const user = await User.findById(req.user.id);

    let elderAccessCode = null;
    if (user?.role === 'caregiver' && user.elderId) {
      const elder = await Elder.findById(user.elderId);
      elderAccessCode = elder?.accessCode || null;
    }

    res.json({
      id: user?._id,
      name: user?.name,
      email: user?.email,
      role: user?.role,
      elderName: user?.elderName,
      elderId: user?.elderId,
      elderAccessCode,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({message: 'Server error', error: error.message});
  }
};

// @desc    Update FCM token
// @route   PUT /api/auth/fcm-token
// @access  Private
const updateFCMToken = async (req, res) => {
  try {
    const {fcmToken} = req.body;

    const user = await User.findByIdAndUpdate(
      req.user.id,
      {fcmToken},
      {new: true},
    );

    res.json({message: 'FCM token updated', user});
  } catch (error) {
    console.error(error);
    res.status(500).json({message: 'Server error', error: error.message});
  }
};

module.exports = {
  signup,
  login,
  elderLogin,
  getMe,
  updateFCMToken,
};

