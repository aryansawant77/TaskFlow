import argon2 from 'argon2';

const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
};

/**
 * Hashes a plaintext password using Argon2id with an automatically generated
 * cryptographically random salt.
 * @param {string} password
 * @returns {Promise<string>}
 */
export const hashPassword = async (password) => {
  if (typeof password !== 'string' || password.length === 0) {
    throw new Error('Password must be a non-empty string');
  }

  return argon2.hash(password, ARGON2_OPTIONS);
};

/**
 * Verifies a plaintext password against an existing Argon2id hash.
 * @param {string} hash
 * @param {string} password
 * @returns {Promise<boolean>}
 */
export const verifyPassword = async (hash, password) => {
  if (typeof hash !== 'string' || hash.length === 0) {
    return false;
  }
  if (typeof password !== 'string' || password.length === 0) {
    return false;
  }

  try {
    return await argon2.verify(hash, password);
  } catch {
    return false;
  }
};

