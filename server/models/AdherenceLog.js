const mongoose = require('mongoose');

const adherenceLogSchema = new mongoose.Schema(
  {
    medicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Medication',
      required: true,
    },
    elderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Elder',
      required: true,
    },
    medicationName: {
      type: String,
      required: true,
    },
    dosage: {
      type: String,
    },
    scheduledTime: {
      type: Date,
    },
    actualTime: {
      type: Date,
    },
    status: {
      type: String,
      enum: ['taken', 'missed', 'skipped'],
      required: true,
    },
    notes: {
      type: String,
      trim: true,
    },
    notificationSent: {
      type: Boolean,
      default: false,
    },
    caregiverNotified: {
      type: Boolean,
      default: false,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  },
);

// Index for efficient querying
adherenceLogSchema.index({elderId: 1, timestamp: -1});
adherenceLogSchema.index({medicationId: 1, timestamp: -1});

module.exports = mongoose.model('AdherenceLog', adherenceLogSchema);
