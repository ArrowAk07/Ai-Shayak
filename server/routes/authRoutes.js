const express = require('express');
const router = express.Router();
const {
  signup,
  login,
  elderLogin, // Import this
  getMe,
  updateFCMToken,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

router.post('/signup', signup);
router.post('/login', login);
router.post('/elder-login', elderLogin); // New Route
router.get('/me', protect, getMe);
router.put('/fcm-token', protect, updateFCMToken);

module.exports = router;