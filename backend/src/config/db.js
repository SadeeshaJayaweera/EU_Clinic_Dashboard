import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

let cachedConnection = null;

const connectDB = async () => {
  try {
    const uri = process.env.MONGODB_URI;

    if (!uri) {
      throw new Error('MONGODB_URI environment variable is not set. Please configure it in Vercel Dashboard → Settings → Environment Variables.');
    }

    // Reuse existing connection (important for serverless cold starts)
    if (cachedConnection && mongoose.connection.readyState === 1) {
      console.log('MongoDB connection reused');
      return cachedConnection;
    }

    // If mongoose is already trying to connect, wait for it
    if (mongoose.connection.readyState === 2) {
      console.log('MongoDB connection already in progress, waiting...');
      return new Promise((resolve, reject) => {
        mongoose.connection.once('connected', () => resolve(mongoose.connection));
        mongoose.connection.once('error', reject);
      });
    }

    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000, // increased timeout for serverless
      maxPoolSize: 10,
      minPoolSize: 5,
      maxIdleTimeMS: 30000,
      serverSelectionRetryDelayMS: 5000,
      heartbeatFrequencyMS: 10000,
    });

    cachedConnection = conn;
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    // Do NOT call process.exit(1) in serverless — it kills the entire runtime sandbox
    console.error(`DB Connection Error: ${error.message}`);
    throw error; // Let the route handler return a 500 response gracefully
  }
};

export default connectDB;
