const AdherenceLog = require('../models/AdherenceLog');
const Medication = require('../models/Medication');
const Elder = require('../models/Elder');
const User = require('../models/User');
const {sendNotificationToCaregiver} = require('../services/notificationService');

// @desc    Get adherence log for an elder
// @route   GET /api/adherence/:elderId
// @access  Private
const getAdherenceLog = async (req, res) => {
  try {
    const {elderId} = req.params;
    const {startDate, endDate, limit = 50} = req.query;

    const query = {elderId};

    // Add date filter if provided
    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate);
      if (endDate) query.timestamp.$lte = new Date(endDate);
    }

    const logs = await AdherenceLog.find(query)
      .sort({timestamp: -1})
      .limit(parseInt(limit))
      .populate('medicationId', 'name dosage');

    res.json(logs);
  } catch (error) {
    console.error(error);
    res.status(500).json({message: 'Server error', error: error.message});
  }
};

// @desc    Log medication adherence
// @route   POST /api/adherence
// @access  Private
const logAdherence = async (req, res) => {
  try {
    const {
      medicationId,
      elderId,
      medicationName,
      dosage,
      status,
      notes,
      timestamp,
    } = req.body;

    // Verify medication exists
    const medication = await Medication.findById(medicationId);
    if (!medication) {
      return res.status(404).json({message: 'Medication not found'});
    }

    // Create adherence log
    const log = await AdherenceLog.create({
      medicationId,
      elderId,
      medicationName,
      dosage,
      status,
      notes,
      actualTime: new Date(),
      timestamp: timestamp || new Date(),
    });

    // If medication was missed, notify caregiver
    if (status === 'missed') {
      const elder = await Elder.findById(elderId);
      if (elder && elder.caregiverId) {
        await sendNotificationToCaregiver(
          elder.caregiverId,
          medicationName,
          'missed',
        );

        // Update log to mark caregiver as notified
        log.caregiverNotified = true;
        await log.save();
      }
    }

    res.status(201).json(log);
  } catch (error) {
    console.error(error);
    res.status(500).json({message: 'Server error', error: error.message});
  }
};

// @desc    Get adherence statistics
// @route   GET /api/adherence/:elderId/stats
// @access  Private
const getAdherenceStats = async (req, res) => {
  try {
    const {elderId} = req.params;
    const {days = 7} = req.query;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const logs = await AdherenceLog.find({
      elderId,
      timestamp: {$gte: startDate},
    });

    const total = logs.length;
    const taken = logs.filter(log => log.status === 'taken').length;
    const missed = logs.filter(log => log.status === 'missed').length;
    const skipped = logs.filter(log => log.status === 'skipped').length;

    const adherenceRate = total > 0 ? ((taken / total) * 100).toFixed(2) : 0;

    res.json({
      total,
      taken,
      missed,
      skipped,
      adherenceRate,
      period: `${days} days`,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({message: 'Server error', error: error.message});
  }
};

module.exports = {
  getAdherenceLog,
  logAdherence,
  getAdherenceStats,
};
