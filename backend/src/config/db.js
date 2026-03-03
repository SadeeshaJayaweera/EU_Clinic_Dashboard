import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const connectDB = async () => {
  try {
    const uri = process.env.MONGODB_URI;

    if (!uri) {
      throw new Error('MONGODB_URI environment variable is not set. Please configure it in Vercel Dashboard → Settings → Environment Variables.');
    }

    // Reuse existing connection (important for serverless cold starts)
    if (mongoose.connection.readyState === 1) {
      return mongoose.connection;
    }

    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000, // fail fast on cold starts
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    // Do NOT call process.exit(1) in serverless — it kills the entire runtime sandbox
    console.error(`DB Connection Error: ${error.message}`);
    throw error; // Let the route handler return a 500 response gracefully
  }
};

export default connectDB;
