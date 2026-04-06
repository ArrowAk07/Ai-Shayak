const admin = require('firebase-admin');
const path = require('path');
const Medication = require('../models/Medication');
const Elder = require('../models/Elder');
const User = require('../models/User');
const AdherenceLog = require('../models/AdherenceLog');
const config = require('../config');

// Initialize Firebase Admin SDK
let firebaseInitialized = false;

const loadFirebaseServiceAccount = () => {
  const jsonValue = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (jsonValue) {
    try {
      return JSON.parse(jsonValue);
    } catch (error) {
      console.error(
        'Invalid FIREBASE_SERVICE_ACCOUNT_JSON (must be valid JSON)',
        error.message,
      );
      return null;
    }
  }

  const base64Value = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
  if (base64Value) {
    try {
      const decoded = Buffer.from(String(base64Value).trim(), 'base64').toString(
        'utf8',
      );
      return JSON.parse(decoded);
    } catch (error) {
      console.error(
        'Invalid FIREBASE_SERVICE_ACCOUNT_BASE64 (must decode to valid JSON)',
        error.message,
      );
      return null;
    }
  }

  const serviceAccountPath = config.firebaseServiceAccountPath;
  if (!serviceAccountPath) {
    return null;
  }

  return require(path.resolve(serviceAccountPath));
};

const initializeFirebase = () => {
  if (firebaseInitialized) return;

  try {
    const serviceAccount = loadFirebaseServiceAccount();

    if (!serviceAccount) {
      console.warn(
        'Firebase credentials not configured (set FIREBASE_SERVICE_ACCOUNT_JSON, FIREBASE_SERVICE_ACCOUNT_BASE64, or FIREBASE_SERVICE_ACCOUNT_PATH)',
      );
      return;
    }

    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });

    firebaseInitialized = true;
    console.log('Firebase Admin SDK initialized');
  } catch (error) {
    console.error('Error initializing Firebase:', error.message);
  }
};

// Initialize on module load
initializeFirebase();

/**
 * Send push notification to a device
 */
const sendPushNotification = async (fcmToken, title, body, data = {}) => {
  if (!firebaseInitialized || !fcmToken) {
    console.warn('Cannot send notification: Firebase not initialized or no FCM token');
    return null;
  }

  try {
    const message = {
      notification: {
        title,
        body,
      },
      data,
      token: fcmToken,
    };

    const response = await admin.messaging().send(message);
    console.log('Successfully sent notification:', response);
    return response;
  } catch (error) {
    console.error('Error sending notification:', error);
    return null;
  }
};

/**
 * Send medication reminder to elder
 */
const sendMedicationReminder = async (elder, medication) => {
  try {
    // Get elder's FCM token
    const elderUser = await User.findOne({elderId: elder._id, role: 'elder'});
    
    if (!elderUser || !elderUser.fcmToken) {
      console.log(`No FCM token found for elder ${elder.name}`);
      return;
    }

    const title = 'Medication Reminder';
    const body = `Time to take ${medication.name} - ${medication.dosage}`;
    const data = {
      type: 'medication_reminder',
      medicationId: medication._id.toString(),
      medicationName: medication.name,
      dosage: medication.dosage,
      instructions: medication.instructions || '',
    };

    await sendPushNotification(elderUser.fcmToken, title, body, data);

    console.log(`Reminder sent for ${medication.name} to ${elder.name}`);
  } catch (error) {
    console.error('Error sending medication reminder:', error);
  }
};

/**
 * Send missed dose notification to caregiver
 */
const sendNotificationToCaregiver = async (caregiverId, medicationName, status) => {
  try {
    const caregiver = await User.findById(caregiverId);
    
    if (!caregiver || !caregiver.fcmToken) {
      console.log('No FCM token found for caregiver');
      return;
    }

    const title = 'Medication Alert';
    const body = `${caregiver.elderName} ${status === 'missed' ? 'missed' : 'took'} ${medicationName}`;
    const data = {
      type: 'adherence_alert',
      medicationName,
      status,
    };

    await sendPushNotification(caregiver.fcmToken, title, body, data);

    console.log(`Notification sent to caregiver for ${medicationName}`);
  } catch (error) {
    console.error('Error sending caregiver notification:', error);
  }
};

/**
 * Check for due medications and send reminders
 * This function is called by the cron job
 */
const checkAndSendReminders = async () => {
  try {
    const now = new Date();
    const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    
    console.log(`Checking for medications due at ${currentTime}`);

    // Find all active medications scheduled for this time
    const medications = await Medication.find({
      scheduleTime: currentTime,
      isActive: true,
    });

    console.log(`Found ${medications.length} medications due now`);

    // Send reminders for each medication
    for (const medication of medications) {
      const elder = await Elder.findById(medication.elderId);
      
      if (elder) {
        await sendMedicationReminder(elder, medication);
      }
    }

    // Check for missed doses (medications not logged within threshold)
    await checkForMissedDoses();

  } catch (error) {
    console.error('Error in checkAndSendReminders:', error);
  }
};

/**
 * Check for missed doses and notify caregivers
 */
const checkForMissedDoses = async () => {
  try {
    const thresholdMinutes = config.missedDoseThresholdMinutes;
    const now = new Date();
    const thresholdTime = new Date(now.getTime() - thresholdMinutes * 60000);

    // Get all active medications
    const medications = await Medication.find({isActive: true});

    for (const medication of medications) {
      // Parse schedule time
      const [hours, minutes] = medication.scheduleTime.split(':');
      const scheduledTime = new Date();
      scheduledTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);

      // Check if medication is past due
      if (scheduledTime < thresholdTime && scheduledTime > new Date(now.getTime() - 24 * 60 * 60000)) {
        // Check if already logged today
        const todayStart = new Date(now.setHours(0, 0, 0, 0));
        const existingLog = await AdherenceLog.findOne({
          medicationId: medication._id,
          timestamp: {$gte: todayStart},
        });

        // If not logged and caregiver not notified, send notification
        if (!existingLog || !existingLog.caregiverNotified) {
          const elder = await Elder.findById(medication.elderId);
          if (elder && elder.caregiverId) {
            await sendNotificationToCaregiver(
              elder.caregiverId,
              medication.name,
              'missed',
            );

            // Log as missed if not already logged
            if (!existingLog) {
              await AdherenceLog.create({
                medicationId: medication._id,
                elderId: medication.elderId,
                medicationName: medication.name,
                dosage: medication.dosage,
                status: 'missed',
                scheduledTime: scheduledTime,
                caregiverNotified: true,
                notificationSent: true,
              });
            }
          }
        }
      }
    }
  } catch (error) {
    console.error('Error checking for missed doses:', error);
  }
};

module.exports = {
  sendPushNotification,
  sendMedicationReminder,
  sendNotificationToCaregiver,
  checkAndSendReminders,
};
