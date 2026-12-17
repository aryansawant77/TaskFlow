// Load environment variables before importing modules that rely on process.env
import 'dotenv/config';
import mongoose from 'mongoose';
import app from './app.js';
import { connectDB } from './config/db.js';
import { validateJwtConfig } from './utils/generateToken.js';
import { validateCsrfConfig } from './middleware/csrfMiddleware.js';

const PORT = process.env.PORT || 5000;

let server;
let isShuttingDown = false;

/**
 * Gracefully closes the HTTP server and MongoDB connection on termination signals.
 * @param {string} signal
 */
const gracefulShutdown = async (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`\n${signal} received. Shutting down TaskFlow server gracefully...`);

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((err) => {
          if (err) return reject(err);
          console.log('HTTP server closed.');
          resolve();
        });
      });
    }

    if (mongoose.connection.readyState !== 0) {
      mongoose.connection.removeAllListeners('disconnected');
      await mongoose.connection.close();
      console.log('MongoDB connection closed.');
    }

    process.exit(0);
  } catch (error) {
    console.error(`Error during graceful shutdown: ${error.message}`);
    process.exit(1);
  }
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

/**
 * Connects to MongoDB first, then starts the Express HTTP server.
 */
const startServer = async () => {
  try {
    validateJwtConfig();
    validateCsrfConfig();
    await connectDB();

    server = app.listen(PORT, () => {
      console.log(`TaskFlow API running on port ${PORT}`);
    });

    server.on('error', async (error) => {
      if (error.code === 'EADDRINUSE') {
        console.error(`Startup error: Port ${PORT} is already in use.`);
      } else {
        console.error(`Server startup error: ${error.message}`);
      }

      if (mongoose.connection.readyState !== 0) {
        await mongoose.connection.close().catch(() => {});
      }
      process.exit(1);
    });
  } catch (error) {
    console.error(`Failed to initialize TaskFlow server: ${error.message}`);
    process.exit(1);
  }
};

startServer();
