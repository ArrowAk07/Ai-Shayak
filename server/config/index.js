const dotenv = require('dotenv');

dotenv.config();

module.exports = {
  port: process.env.PORT || 3000,
  mongodbUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpire: process.env.JWT_EXPIRE || '7d',
  nodeEnv: process.env.NODE_ENV || 'development',
  firebaseServiceAccountPath: process.env.FIREBASE_SERVICE_ACCOUNT_PATH,
  notificationCheckInterval: process.env.NOTIFICATION_CHECK_INTERVAL,
  missedDoseThresholdMinutes: parseInt(process.env.MISSED_DOSE_THRESHOLD_MINUTES) || 30,
};
