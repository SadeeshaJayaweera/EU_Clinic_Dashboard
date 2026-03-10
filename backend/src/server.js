import express from 'express';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import Clinic from './models/Clinic.js';
import moment from 'moment-timezone';

dotenv.config();

const app = express();

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// CORS
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
  } else {
    next();
  }
});

// Request logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Health check with database connectivity test
app.get('/health', async (req, res) => {
  try {
    await connectDB();
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      database: 'connected'
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      timestamp: new Date().toISOString(),
      database: 'disconnected',
      error: error.message
    });
  }
});

// Helper function to check if a clinic is open at a specific time (Sri Lankan time)
function processClinicsCurrentStatus(clinics) {
  const slTime = moment().tz('Asia/Colombo');
  const currentDayStr = slTime.format('dddd').toLowerCase();

  return clinics.map(clinic => {
    let isOpen = false;
    let slTimeStr = slTime.format();

    // Evaluate if the clinic is technically open
    // A simplistic evaluation assuming they're in EU times
    // To do it correctly, we should parse clinic's timezone and compare
    // For now we pass parsed data.
    const todayHours = clinic.parsedHours?.[currentDayStr];

    if (todayHours && !todayHours.isClosed) {
      const clinicTz = clinic.timezone || 'Europe/London'; // Approximate
      const localTime = moment().tz(clinicTz);

      if (todayHours.segments && todayHours.segments.length > 0) {
        for (const segment of todayHours.segments) {
          const openTime = moment.tz(`${localTime.format('YYYY-MM-DD')} ${segment.open}`, 'YYYY-MM-DD HH:mm', clinicTz);
          const closeTime = moment.tz(`${localTime.format('YYYY-MM-DD')} ${segment.close}`, 'YYYY-MM-DD HH:mm', clinicTz);
          if (localTime.isBetween(openTime, closeTime, null, '[]')) {
            isOpen = true;
            break;
          }
        }
      } else if (todayHours.open && todayHours.close) {
        // Fallback for older seeded data without segments array
        const openTime = moment.tz(`${localTime.format('YYYY-MM-DD')} ${todayHours.open}`, 'YYYY-MM-DD HH:mm', clinicTz);
        const closeTime = moment.tz(`${localTime.format('YYYY-MM-DD')} ${todayHours.close}`, 'YYYY-MM-DD HH:mm', clinicTz);

        if (localTime.isBetween(openTime, closeTime, null, '[]')) {
          isOpen = true;
        }
      } else if (clinic[currentDayStr] && clinic[currentDayStr].toLowerCase().includes('open 24 hours')) {
        isOpen = true;
      }
    } else if (clinic[currentDayStr] && clinic[currentDayStr].toLowerCase().includes('open 24 hours')) {
      isOpen = true;
    }

    return {
      ...clinic._doc,
      isOpenNow: isOpen,
      slCurrentTime: slTime.format('YYYY-MM-DD HH:mm:ss Z'),
    };
  });
}

// Clinics endpoints
app.get('/api/clinics', async (req, res) => {
  try {
    // Ensure database connection
    await connectDB();

    const filter = req.query.status; // 'open' | 'closed' | undefined
    let clinics = await Clinic.find({}); // Fetch all clinics without artificial limit

    const processed = processClinicsCurrentStatus(clinics);
    let finalClinics = processed;

    if (filter === 'open') {
      finalClinics = processed.filter(c => c.isOpenNow);
    } else if (filter === 'closed') {
      finalClinics = processed.filter(c => !c.isOpenNow);
    }

    res.json({
      success: true,
      data: finalClinics,
      count: finalClinics.length
    });
  } catch (error) {
    console.error('GET /api/clinics error:', error.message);
    res.status(500).json({
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// CRUD for Admin
app.post('/api/clinics', async (req, res) => {
  try {
    // Ensure database connection
    await connectDB();

    console.log('POST /api/clinics - Request body:', JSON.stringify(req.body, null, 2));

    const clinic = new Clinic(req.body);
    await clinic.save();

    console.log('POST /api/clinics - Created clinic:', clinic._id);
    res.status(201).json({ success: true, data: clinic });
  } catch (error) {
    console.error('POST /api/clinics error:', error.message);
    res.status(400).json({
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

app.put('/api/clinics/:id', async (req, res) => {
  try {
    // Ensure database connection
    await connectDB();

    console.log(`PUT /api/clinics/${req.params.id} - Request body:`, JSON.stringify(req.body, null, 2));

    const clinic = await Clinic.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    if (!clinic) {
      console.log(`PUT /api/clinics/${req.params.id} - Clinic not found`);
      return res.status(404).json({
        success: false,
        error: 'Clinic not found',
        timestamp: new Date().toISOString()
      });
    }

    console.log(`PUT /api/clinics/${req.params.id} - Updated clinic:`, JSON.stringify(clinic, null, 2));
    res.json({ success: true, data: clinic });
  } catch (error) {
    console.error(`PUT /api/clinics/${req.params.id} - Error:`, error.message);
    res.status(400).json({
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

app.delete('/api/clinics/:id', async (req, res) => {
  try {
    // Ensure database connection
    await connectDB();

    console.log(`DELETE /api/clinics/${req.params.id}`);

    const clinic = await Clinic.findByIdAndDelete(req.params.id);
    if (!clinic) {
      console.log(`DELETE /api/clinics/${req.params.id} - Clinic not found`);
      return res.status(404).json({
        success: false,
        error: 'Clinic not found',
        timestamp: new Date().toISOString()
      });
    }

    console.log(`DELETE /api/clinics/${req.params.id} - Deleted successfully`);
    res.json({ success: true, data: {} });
  } catch (error) {
    console.error(`DELETE /api/clinics/${req.params.id} - Error:`, error.message);
    res.status(400).json({
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

app.get('/api/clinics/countries/list', (req, res) => {
  res.json({ success: true, data: ['Multiple EU Countries'], count: 1 });
});

app.get('/api/clinics/:id', (req, res) => {
  res.json({ success: true, data: null, error: 'Not found' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, error: 'Not Found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    success: false,
    error: process.env.NODE_ENV === 'production' ? 'Internal Server Error' : err.message,
  });
});

// Start server
const PORT = process.env.PORT || 5000;

// Only start server in development
if (process.env.NODE_ENV !== 'production') {
  app.listen(PORT, () => {
    console.log(`✓ Server is running on http://localhost:${PORT}`);
    console.log(`✓ Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`✓ Health check: http://localhost:${PORT}/health`);
  });
}

// Export the app for Vercel
export default app;

