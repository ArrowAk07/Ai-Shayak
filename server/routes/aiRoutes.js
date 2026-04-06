// server/routes/aiRoutes.js
const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');

console.log('AI routes initialized');

// The app will POST voice text here
router.post('/process-command', aiController.processVoiceCommand);

module.exports = router;