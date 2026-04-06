const mongoose = require('mongoose');

const elderSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide elder name'],
      trim: true,
    },
    // --- NEW: The Magic Login Code ---
    accessCode: {
      type: String,
      required: true,
      unique: true, 
    },
    // ---------------------------------
    age: {
      type: Number,
      min: 0,
    },
    caregiverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    medicalConditions: [
      {
        type: String,
        trim: true,
      },
    ],
    emergencyContact: {
      name: String,
      phone: String,
      relationship: String,
    },
    fcmToken: {
      type: String,
    },
    preferredLanguage: {
      type: String,
      default: 'en',
      enum: ['en', 'hi', 'bn', 'ta', 'te', 'mr', 'gu', 'kn', 'ml', 'pa'],
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model('Elder', elderSchema);