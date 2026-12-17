import { HEALTH_ENDPOINT } from '../utils/apiConstants.js';
import api from './api.js';

/**
 * Checks TaskFlow Express API and MongoDB Atlas connectivity via GET /api/health.
 *
 * @param {{ signal?: AbortSignal, client?: import('axios').AxiosInstance }} [options]
 * @returns {Promise<{ ok: boolean, message: string, database: string }>}
 */
export const checkApiHealth = async ({ signal, client = api } = {}) => {
  const response = await client.get(HEALTH_ENDPOINT, { signal });
  const payload = response?.data || {};

  return {
    ok: Boolean(payload.success),
    message: typeof payload.message === 'string' ? payload.message : '',
    database: typeof payload.database === 'string' ? payload.database : 'Unknown',
  };
};
