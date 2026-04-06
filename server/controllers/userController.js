const User = require('../models/User');
const Elder = require('../models/Elder');

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate('elderId');
    res.json(user);
  } catch (error) {
    console.error(error);
    res.status(500).json({message: 'Server error', error: error.message});
  }
};

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
const updateUserProfile = async (req, res) => {
  try {
    const {name, phone, elderName} = req.body;

    const updateData = {};
    if (name) updateData.name = name;
    if (phone) updateData.phone = phone;
    if (elderName) updateData.elderName = elderName;

    const user = await User.findByIdAndUpdate(
      req.user.id,
      updateData,
      {new: true, runValidators: true},
    );

    res.json(user);
  } catch (error) {
    console.error(error);
    res.status(500).json({message: 'Server error', error: error.message});
  }
};

// @desc    Get elder profile
// @route   GET /api/users/elder/:id
// @access  Private
const getElderProfile = async (req, res) => {
  try {
    const elder = await Elder.findById(req.params.id);

    if (!elder) {
      return res.status(404).json({message: 'Elder not found'});
    }

    // Check if the logged-in user is the caregiver
    if (elder.caregiverId.toString() !== req.user.id) {
      return res.status(403).json({message: 'Not authorized'});
    }

    res.json(elder);
  } catch (error) {
    console.error(error);
    res.status(500).json({message: 'Server error', error: error.message});
  }
};

// @desc    Update elder profile
// @route   PUT /api/users/elder/:id
// @access  Private
const updateElderProfile = async (req, res) => {
  try {
    const elder = await Elder.findById(req.params.id);

    if (!elder) {
      return res.status(404).json({message: 'Elder not found'});
    }

    // Check if the logged-in user is the caregiver
    if (elder.caregiverId.toString() !== req.user.id) {
      return res.status(403).json({message: 'Not authorized'});
    }

    const {name, age, medicalConditions, emergencyContact, preferredLanguage} = req.body;

    const updateData = {};
    if (name) updateData.name = name;
    if (age) updateData.age = age;
    if (medicalConditions) updateData.medicalConditions = medicalConditions;
    if (emergencyContact) updateData.emergencyContact = emergencyContact;
    if (preferredLanguage) updateData.preferredLanguage = preferredLanguage;

    const updatedElder = await Elder.findByIdAndUpdate(
      req.params.id,
      updateData,
      {new: true, runValidators: true},
    );

    res.json(updatedElder);
  } catch (error) {
    console.error(error);
    res.status(500).json({message: 'Server error', error: error.message});
  }
};

module.exports = {
  getUserProfile,
  updateUserProfile,
  getElderProfile,
  updateElderProfile,
};
