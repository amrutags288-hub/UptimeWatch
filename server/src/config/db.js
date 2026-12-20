const mongoose = require('mongoose');

// The connection is cached on `global` so serverless platforms (Vercel) reuse it between
// invocations instead of opening a new connection for every request.
const cached = global.__uptimewatchMongo || (global.__uptimewatchMongo = { conn: null, promise: null });

async function connectDB(uri = process.env.MONGO_URI) {
  if (!uri) throw new Error('MONGO_URI is not set');
  if (cached.conn) return cached.conn;
  if (!cached.promise) {
    cached.promise = mongoose.connect(uri, { serverSelectionTimeoutMS: 8000, bufferCommands: false });
  }
  try {
    cached.conn = await cached.promise;
    console.log('MongoDB connected');
  } catch (err) {
    cached.promise = null; // allow a retry on the next request
    throw err;
  }
  return cached.conn;
}

module.exports = connectDB;
