const express = require('express');
const router = express.Router();
const {
  getUserProfile,
  updateUserProfile,
  getElderProfile,
  updateElderProfile,
} = require('../controllers/userController');
const {protect} = require('../middleware/authMiddleware');

router.get('/profile', protect, getUserProfile);
router.put('/profile', protect, updateUserProfile);
router.get('/elder/:id', protect, getElderProfile);
router.put('/elder/:id', protect, updateElderProfile);

module.exports = router;
