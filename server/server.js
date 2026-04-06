const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const cron = require('node-cron');
const {checkAndSendReminders} = require('./services/notificationService');

// Load environment variables
dotenv.config();

// Connect to database
connectDB();

// Initialize Express app
const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({extended: true}));

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/medications', require('./routes/medicationRoutes'));
app.use('/api/adherence', require('./routes/adherenceRoutes'));
app.use('/api/ai', require('./routes/aiRoutes'));

if (process.env.NODE_ENV !== 'production') {
  const collectRoutes = () => {
    const routes = [];
    app._router.stack.forEach(layer => {
      if (layer.route?.path) {
        const methods = Object.keys(layer.route.methods)
          .map(method => method.toUpperCase())
          .join(',');
        routes.push(`${methods} ${layer.route.path}`);
      } else if (layer.name === 'router' && layer.handle?.stack) {
        layer.handle.stack.forEach(nested => {
          if (nested.route?.path) {
            const methods = Object.keys(nested.route.methods)
              .map(method => method.toUpperCase())
              .join(',');
            routes.push(`${methods} ${layer.regexp?.source?.replace('^\\','/') || ''}${nested.route.path}`);
          }
        });
      }
    });
    return routes;
  };
  console.log('Registered routes:', collectRoutes());
}
// Health check route
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'AI Sahayak Server is running',
    timestamp: new Date().toISOString(),
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

// Schedule notification checks
const cronInterval = process.env.NOTIFICATION_CHECK_INTERVAL || '*/1 * * * *';
cron.schedule(cronInterval, () => {
  console.log('Running scheduled notification check...');
  checkAndSendReminders();
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV}`);
});

module.exports = app;
