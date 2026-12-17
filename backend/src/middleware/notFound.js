import ApiResponse from '../utils/ApiResponse.js';

/**
 * Handles requests to undefined API endpoints without exposing internal paths.
 */
export const notFound = (_req, res) => {
  return ApiResponse.error(res, {
    statusCode: 404,
    message: 'Route not found',
  });
};

export default notFound;

