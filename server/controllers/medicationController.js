const Medication = require('../models/Medication');
const Elder = require('../models/Elder');

// @desc    Get all medications for an elder
// @route   GET /api/medications/:elderId
// @access  Private
const getMedications = async (req, res) => {
  try {
    const {elderId} = req.params;

    const medications = await Medication.find({
      elderId,
      isActive: true,
    }).sort({scheduleTime: 1});

    res.json(medications);
  } catch (error) {
    console.error(error);
    res.status(500).json({message: 'Server error', error: error.message});
  }
};

// @desc    Get single medication
// @route   GET /api/medications/single/:id
// @access  Private
const getMedication = async (req, res) => {
  try {
    const medication = await Medication.findById(req.params.id);

    if (!medication) {
      return res.status(404).json({message: 'Medication not found'});
    }

    res.json(medication);
  } catch (error) {
    console.error(error);
    res.status(500).json({message: 'Server error', error: error.message});
  }
};

// @desc    Create new medication
// @route   POST /api/medications
// @access  Private (Caregiver only)
const createMedication = async (req, res) => {
  try {
    const {
      name,
      dosage,
      scheduleTime,
      elderId,
      imageUrl,
      instructions,
      sideEffects,
      doctorNotes,
      frequency,
      daysOfWeek,
      startDate,
    } = req.body;

    if (!elderId) {
      return res.status(400).json({message: 'elderId is required'});
    }

    const elder = await Elder.findById(elderId);
    if (!elder) {
      return res.status(404).json({message: 'Elder not found'});
    }

    if (elder.caregiverId.toString() !== req.user.id) {
      return res.status(403).json({message: 'Not authorized'});
    }

    const normalizedStart = startDate ? new Date(startDate) : new Date();
    normalizedStart.setHours(0, 0, 0, 0);

    const normalizedDays = Array.isArray(daysOfWeek)
      ? Array.from(
          new Set(
            daysOfWeek
              .map(Number)
              .filter(day => Number.isInteger(day) && day >= 0 && day <= 6),
          ),
        )
      : [];

    const medication = await Medication.create({
      name,
      dosage,
      scheduleTime,
      elderId,
      imageUrl,
      instructions,
      sideEffects,
      doctorNotes,
      frequency: frequency || 'daily',
      daysOfWeek: normalizedDays,
      startDate: normalizedStart,
    });

    res.status(201).json(medication);
  } catch (error) {
    console.error(error);
    res.status(500).json({message: 'Server error', error: error.message});
  }
};

// @desc    Update medication
// @route   PUT /api/medications/:id
// @access  Private (Caregiver only)
const updateMedication = async (req, res) => {
  try {
    const medication = await Medication.findById(req.params.id);

    if (!medication) {
      return res.status(404).json({message: 'Medication not found'});
    }

    // Verify caregiver owns this medication
    const elder = await Elder.findById(medication.elderId);
    if (elder.caregiverId.toString() !== req.user.id) {
      return res.status(403).json({message: 'Not authorized'});
    }

    const {
      name,
      dosage,
      scheduleTime,
      imageUrl,
      instructions,
      sideEffects,
      doctorNotes,
      frequency,
      daysOfWeek,
      isActive,
      startDate,
      lastTakenAt,
      lastStatus,
    } = req.body;

    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (dosage !== undefined) updateData.dosage = dosage;
    if (scheduleTime !== undefined) updateData.scheduleTime = scheduleTime;
    if (imageUrl !== undefined) updateData.imageUrl = imageUrl;
    if (instructions !== undefined) updateData.instructions = instructions;
    if (sideEffects !== undefined) updateData.sideEffects = sideEffects;
    if (doctorNotes !== undefined) updateData.doctorNotes = doctorNotes;
    if (frequency !== undefined) updateData.frequency = frequency;
    if (daysOfWeek !== undefined) {
      updateData.daysOfWeek = Array.isArray(daysOfWeek)
        ? Array.from(
            new Set(
              daysOfWeek
                .map(Number)
                .filter(day => Number.isInteger(day) && day >= 0 && day <= 6),
            ),
          )
        : [];
    }
    if (isActive !== undefined) updateData.isActive = isActive;
    if (startDate !== undefined) {
      if (startDate) {
        const normalizedStart = new Date(startDate);
        normalizedStart.setHours(0, 0, 0, 0);
        updateData.startDate = normalizedStart;
      }
    }
    if (lastTakenAt !== undefined) {
      updateData.lastTakenAt = lastTakenAt ? new Date(lastTakenAt) : undefined;
    }
    if (lastStatus !== undefined) updateData.lastStatus = lastStatus;

    const updatedMedication = await Medication.findByIdAndUpdate(
      req.params.id,
      updateData,
      {new: true, runValidators: true},
    );

    res.json(updatedMedication);
  } catch (error) {
    console.error(error);
    res.status(500).json({message: 'Server error', error: error.message});
  }
};

// @desc    Delete medication
// @route   DELETE /api/medications/:id
// @access  Private (Caregiver only)
const deleteMedication = async (req, res) => {
  try {
    const medication = await Medication.findById(req.params.id);

    if (!medication) {
      return res.status(404).json({message: 'Medication not found'});
    }

    // Verify caregiver owns this medication
    const elder = await Elder.findById(medication.elderId);
    if (elder.caregiverId.toString() !== req.user.id) {
      return res.status(403).json({message: 'Not authorized'});
    }

    // Soft delete by setting isActive to false
    await Medication.findByIdAndUpdate(req.params.id, {isActive: false});

    res.json({message: 'Medication deleted'});
  } catch (error) {
    console.error(error);
    res.status(500).json({message: 'Server error', error: error.message});
  }
};

module.exports = {
  getMedications,
  getMedication,
  createMedication,
  updateMedication,
  deleteMedication,
};
