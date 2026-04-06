const express = require('express');
const router = express.Router();
const {
  getMedications,
  getMedication,
  createMedication,
  updateMedication,
  deleteMedication,
} = require('../controllers/medicationController');
const {protect, caregiverOnly} = require('../middleware/authMiddleware');

router.get('/:elderId', protect, getMedications);
router.get('/single/:id', protect, getMedication);
router.post('/', protect, caregiverOnly, createMedication);
router.put('/:id', protect, caregiverOnly, updateMedication);
router.delete('/:id', protect, caregiverOnly, deleteMedication);

module.exports = router;
