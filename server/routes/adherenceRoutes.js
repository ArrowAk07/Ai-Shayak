const express = require('express');
const router = express.Router();
const {
  getAdherenceLog,
  logAdherence,
  getAdherenceStats,
} = require('../controllers/adherenceController');
const {protect} = require('../middleware/authMiddleware');

router.get('/:elderId', protect, getAdherenceLog);
router.post('/', protect, logAdherence);
router.get('/:elderId/stats', protect, getAdherenceStats);

module.exports = router;
