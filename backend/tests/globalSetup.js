import { MongoBinary } from 'mongodb-memory-server';

/**
 * Ensures the MongoDB Memory Server binary is downloaded once before test workers spawn,
 * preventing concurrent multi-worker downloads and hook timeouts on fresh installations.
 */
export async function setup() {
  if (process.env.MONGOMS_SYSTEM_BINARY) {
    return;
  }

  await MongoBinary.getPath();
}
