import api from './api.js'

/**
 * Normalize and rethrow API errors in a consistent shape.
 *
 * @param {any} error - Error thrown by API layer.
 * @param {string} fallbackMessage - Default message if none is provided.
 * @throws {{message: string, status: number, data: any}}
 */
function handleServiceError(error, fallbackMessage) {
  throw {
    message: error?.message || fallbackMessage,
    status: error?.status || 500,
    data: error?.data || null,
  }
}

/**
 * Fetch AI-generated insights for the current user.
 *
 * @returns {Promise<Array<object>>} Array of insight objects.
 */
export async function getInsights() {
  try {
    const response = await api.get('/insights')
    return Array.isArray(response) ? response : []
  } catch (error) {
    handleServiceError(error, 'Failed to fetch insights')
  }
}

/**
 * Fetch summary task statistics for the current user.
 *
 * @returns {Promise<object>} Statistics object.
 */
export async function getStats() {
  try {
    const response = await api.get('/insights/stats')
    return response || {}
  } catch (error) {
    handleServiceError(error, 'Failed to fetch stats')
  }
}
