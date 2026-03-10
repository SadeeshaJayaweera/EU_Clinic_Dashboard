import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

// Global connection cache for serverless
let cachedConnection = null;

const connectDB = async () => {
  try {
    const uri = process.env.MONGODB_URI;

    if (!uri) {
      throw new Error('MONGODB_URI environment variable is not set. Please configure it in Vercel Dashboard → Settings → Environment Variables.');
    }

    // Add database name to URI if not present
    const finalUri = uri.includes('/?')
      ? uri.replace('/?', '/clinics_dashboard?')
      : uri.includes('?')
        ? uri
        : `${uri}/clinics_dashboard`;

    // Return cached connection if available and active
    if (cachedConnection && mongoose.connection.readyState === 1) {
      console.log('MongoDB: Reusing existing connection');
      return cachedConnection;
    }

    // If connection is connecting, wait for it
    if (mongoose.connection.readyState === 2) {
      console.log('MongoDB: Connection in progress, waiting...');
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('Connection timeout')), 15000);
        mongoose.connection.once('connected', () => {
          clearTimeout(timeout);
          resolve();
        });
        mongoose.connection.once('error', (err) => {
          clearTimeout(timeout);
          reject(err);
        });
      });
      return mongoose.connection;
    }

    // Close any existing connections
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }

    console.log('MongoDB: Establishing new connection...');

    // Minimal compatible settings for Mongoose 9+ and Vercel
    const conn = await mongoose.connect(finalUri, {
      serverSelectionTimeoutMS: 15000,
      connectTimeoutMS: 15000,
      socketTimeoutMS: 15000,
    });

    cachedConnection = conn;
    console.log(`MongoDB Connected: ${conn.connection.host} (DB: ${conn.connection.name})`);

    // Handle connection events
    conn.connection.on('error', (err) => {
      console.error('MongoDB connection error:', err.message);
      cachedConnection = null;
    });

    conn.connection.on('disconnected', () => {
      console.log('MongoDB disconnected');
      cachedConnection = null;
    });

    return conn;
  } catch (error) {
    console.error(`MongoDB Connection Error: ${error.message}`);
    cachedConnection = null;
    throw error;
  }
};

export default connectDB;
