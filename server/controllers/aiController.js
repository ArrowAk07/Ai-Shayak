// server/controllers/aiController.js
const axios = require('axios');
const AdherenceLog = require('../models/AdherenceLog');
const Medication = require('../models/Medication');
const Elder = require('../models/Elder');
const {sendNotificationToCaregiver} = require('../services/notificationService');

// Allow configuring the AI brain endpoint via environment variable so it works on any network
const PYTHON_AI_URL = process.env.PYTHON_AI_URL || 'http://127.0.0.1:5000/predict';

exports.processVoiceCommand = async (req, res) => {
  const { text, elderId, medicationId } = req.body;

  try {
    // 1. Send Text to Python AI Brain
    const aiResponse = await axios.post(PYTHON_AI_URL, {
      text: text,
      context: 'reminder' // Giving context helps the AI
    });

    const {
      intent,
      response_text: responseText,
      message: legacyMessage,
      medication: updatedMedicationPayload,
    } = aiResponse.data || {};

    const aiMessage = (legacyMessage || responseText || '').trim();
    const safeMessage = aiMessage || 'I am here if you need anything.';
    console.log(`AI Predicted: ${intent}`);

    // 2. Perform Database Action based on Intent
    let updatedMedication = updatedMedicationPayload || null;

    if (!updatedMedication && medicationId && elderId && (intent === 'taken' || intent === 'refused' || intent === 'missed')) {
      const medication = await Medication.findById(medicationId);

      if (medication) {
        const status = intent === 'taken' ? 'taken' : 'missed';
        const now = new Date();

        await AdherenceLog.create({
          medicationId: medication._id,
          elderId,
          medicationName: medication.name,
          dosage: medication.dosage,
          status,
          actualTime: now,
          timestamp: now,
        });

        updatedMedication = await Medication.findByIdAndUpdate(
          medicationId,
          {
            lastTakenAt: now,
            lastStatus: status,
          },
          {new: true},
        );

        if (status === 'missed') {
          const elder = await Elder.findById(elderId);
          if (elder?.caregiverId) {
            await sendNotificationToCaregiver(
              elder.caregiverId,
              medication.name,
              'missed',
            );
          }
        }

        console.log(`Database Updated: Medication ${status}`);
      }
    }

    // 3. Send the AI's spoken response back to the App
    res.status(200).json({ 
      success: true, 
      intent: intent,
      message: safeMessage,
      medication: updatedMedication,
    });

  } catch (error) {
    console.error("AI Error:", error.message);
    res.status(500).json({ success: false, message: "AI Brain is sleeping." });
  }
};