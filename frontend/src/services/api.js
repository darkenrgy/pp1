import axios from 'axios'

/**
 * Resolve API base URL based on runtime environment.
 *
 * Development defaults to local Flask backend.
 * Production can override via VITE_API_BASE_URL.
 */
const API_BASE_URL = import.meta.env.PROD
	? import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'
	: 'http://localhost:5000/api'

/**
 * Shared axios instance for all frontend API calls.
 */
const api = axios.create({
	baseURL: API_BASE_URL,
	timeout: 10000,
	headers: {
		'Content-Type': 'application/json',
	},
})

/**
 * Request interceptor:
 * - Logs outgoing requests in development mode.
 */
api.interceptors.request.use(
	(config) => {
		if (import.meta.env.DEV) {
			console.log('[API Request]', {
				method: config.method,
				url: `${config.baseURL || ''}${config.url || ''}`,
				params: config.params,
				data: config.data,
			})
		}
		return config
	},
	(error) => Promise.reject(error)
)

/**
 * Response interceptor:
 * - Returns response.data directly on success.
 * - Logs and normalizes errors in development mode.
 */
api.interceptors.response.use(
	(response) => response.data,
	(error) => {
		const formattedError = {
			message:
				error?.response?.data?.error ||
				error?.response?.data?.message ||
				error?.message ||
				'Unexpected API error',
			status: error?.response?.status || 500,
			data: error?.response?.data || null,
			url: error?.config?.url || null,
			method: error?.config?.method || null,
		}

		if (import.meta.env.DEV) {
			console.error('[API Error]', formattedError)
		}

		return Promise.reject(formattedError)
	}
)

export default api
