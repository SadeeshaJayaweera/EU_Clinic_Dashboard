#!/usr/bin/env node

// Database connection test script
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from './backend/src/config/db.js';
import Clinic from './backend/src/models/Clinic.js';

dotenv.config({ path: './backend/.env' });

async function testDatabaseConnection() {
  console.log('🧪 Testing Database Connection...\n');

  try {
    console.log('1. Environment Variables:');
    console.log('   - NODE_ENV:', process.env.NODE_ENV);
    console.log('   - MONGODB_URI:', process.env.MONGODB_URI ? 'Set (hidden for security)' : 'NOT SET');
    console.log('');

    console.log('2. Attempting to connect to MongoDB...');
    const connection = await connectDB();
    console.log('✅ Database connection successful');
    console.log('   - Host:', connection.connection.host);
    console.log('   - Database:', connection.connection.name);
    console.log('   - Ready State:', connection.connection.readyState);
    console.log('');

    console.log('3. Testing clinic collection operations...');

    // Test count
    const count = await Clinic.countDocuments();
    console.log(`✅ Clinic collection accessible - ${count} documents found`);

    // Test find operation
    const sampleClinics = await Clinic.find({}).limit(2);
    console.log(`✅ Sample query successful - Retrieved ${sampleClinics.length} sample clinics`);

    if (sampleClinics.length > 0) {
      console.log('   - First clinic:', sampleClinics[0].clinic_name || 'No name');
    }

    console.log('');
    console.log('🎉 Database connectivity test PASSED!');
    console.log('');
    console.log('✨ Your MongoDB connection is working correctly.');
    console.log('✨ The application should now work properly on Vercel.');

  } catch (error) {
    console.error('❌ Database connectivity test FAILED:');
    console.error('   Error:', error.message);
    console.error('');

    if (error.message.includes('MONGODB_URI')) {
      console.log('🔧 Fix: Set the MONGODB_URI environment variable in Vercel Dashboard');
    } else if (error.message.includes('authentication')) {
      console.log('🔧 Fix: Check your MongoDB username and password');
    } else if (error.message.includes('network')) {
      console.log('🔧 Fix: Check MongoDB Atlas network access settings');
    } else if (error.message.includes('timeout')) {
      console.log('🔧 Fix: Your MongoDB cluster might be paused or unreachable');
    }

    process.exit(1);
  } finally {
    // Clean up connection
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
      console.log('Connection closed.');
    }
  }
}

// Run the test
testDatabaseConnection();
