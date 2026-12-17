import mongoose from 'mongoose';

let listenersRegistered = false;

/**
 * Formats MongoDB errors without leaking connection strings or credentials.
 * @param {Error} error
 * @returns {string}
 */
const formatDbErrorMessage = (error) => {
  const rawMessage = error?.message || 'Unknown database error';
  const sanitized = rawMessage.replace(/mongodb(\+srv)?:\/\/[^\s'"]+/gi, '[REDACTED_URI]');

  if (
    error?.name === 'MongoParseError' ||
    /invalid scheme|invalid connection string|unescaped|parse/i.test(sanitized)
  ) {
    return 'Invalid MongoDB connection string.';
  }

  if (
    error?.code === 8000 ||
    error?.code === 18 ||
    /authentication failed|auth failed|bad auth/i.test(sanitized)
  ) {
    return 'Database authentication failed.';
  }

  if (
    error?.name === 'MongoServerSelectionError' ||
    error?.name === 'MongoNetworkError' ||
    /ETIMEDOUT|ENOTFOUND|ECONNREFUSED|timed out|selection timed out/i.test(sanitized)
  ) {
    return 'Database network connectivity failure or connection timeout.';
  }

  return sanitized;
};

/**
 * Registers Mongoose connection lifecycle listeners once.
 */
const registerConnectionListeners = () => {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected unexpectedly.');
  });

  mongoose.connection.on('reconnected', () => {
    console.log('MongoDB reconnected successfully.');
  });

  mongoose.connection.on('error', (error) => {
    console.error(`MongoDB runtime error: ${formatDbErrorMessage(error)}`);
  });
};

/**
 * Connects to MongoDB Atlas using Mongoose.
 * Propagates sanitized initialization errors to the caller.
 */
export const connectDB = async () => {
  const mongoUri = process.env.MONGODB_URI?.trim();

  if (!mongoUri) {
    const missingError = new Error('MONGODB_URI is not defined in environment variables.');
    console.error(`MongoDB Connection Error: ${missingError.message}`);
    throw missingError;
  }

  if (!mongoUri.startsWith('mongodb://') && !mongoUri.startsWith('mongodb+srv://')) {
    const invalidUriError = new Error('Invalid MongoDB connection string.');
    console.error(`MongoDB Connection Error: ${invalidUriError.message}`);
    throw invalidUriError;
  }

  try {
    const uriPathDb = new URL(mongoUri).pathname.replace(/^\/+/, '').trim();
    const connectOptions = {
      serverSelectionTimeoutMS: 10000,
    };

    // Ensure non-test environments target "taskflow" even when MONGODB_URI omits a database path
    if (process.env.NODE_ENV !== 'test') {
      connectOptions.dbName =
        process.env.MONGODB_DB_NAME?.trim() || uriPathDb || 'taskflow';
    }

    const conn = await mongoose.connect(mongoUri, connectOptions);

    registerConnectionListeners();

    console.log('MongoDB Connected Successfully');
    console.log(`Database Name: ${conn.connection.name}`);

    return conn;
  } catch (error) {
    const safeMessage = formatDbErrorMessage(error);
    console.error(`MongoDB Connection Error: ${safeMessage}`);
    throw new Error(safeMessage);
  }
};

export default connectDB;
