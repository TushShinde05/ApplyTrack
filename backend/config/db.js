const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']); // workaround: some networks block SRV lookups

const mongoose = require('mongoose');

/**
 * Connects to MongoDB using the connection string from the environment.
 * Throws on failure so the caller (server.js) can decide how to exit.
 */
const connectDB = async (uri = process.env.MONGO_URI) => {
  if (!uri) {
    throw new Error('MONGO_URI is not defined. Copy .env.example to .env and set it.');
  }
  const conn = await mongoose.connect(uri);
  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
};

module.exports = connectDB;
