const mongoose = require('mongoose');

const medicationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide medication name'],
      trim: true,
    },
    dosage: {
      type: String,
      required: [true, 'Please provide dosage'],
      trim: true,
    },
    scheduleTime: {
      type: String,
      required: [true, 'Please provide schedule time'],
      match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please provide time in HH:MM format'],
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    elderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Elder',
      required: true,
    },
    imageUrl: {
      type: String,
    },
    instructions: {
      type: String,
      trim: true,
    },
    sideEffects: {
      type: String,
      trim: true,
    },
    doctorNotes: {
      type: String,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    frequency: {
      type: String,
      enum: ['daily', 'weekly', 'monthly', 'as-needed'],
      default: 'daily',
    },
    daysOfWeek: [
      {
        type: Number,
        min: 0,
        max: 6,
      },
    ],
    lastTakenAt: {
      type: Date,
    },
    lastStatus: {
      type: String,
      enum: ['taken', 'missed'],
    },
  },
  {
    timestamps: true,
  },
);

// Index for efficient querying
medicationSchema.index({elderId: 1, scheduleTime: 1});

module.exports = mongoose.model('Medication', medicationSchema);
