import api from './api.js'

let isChatServiceLoading = false

/**
 * Get current loading state for chat service requests.
 *
 * @returns {boolean} True when a chat request is in progress.
 */
export function getChatServiceLoading() {
	return isChatServiceLoading
}

/**
 * Send a user message to the chat API.
 *
 * @param {string} message - User message text.
 * @returns {Promise<{message: string, entities: object, task: object|null, intent?: object, confidence?: number}>}
 */
export async function sendMessage(message) {
	isChatServiceLoading = true
	try {
		const response = await api.post('/chat', { message })
		return response
	} catch (error) {
		throw {
			message: error?.message || 'Failed to send message',
			status: error?.status || 500,
			data: error?.data || null,
		}
	} finally {
		isChatServiceLoading = false
	}
}

/**
 * Fetch recent chat history.
 *
 * @returns {Promise<Array<{id: number, user_id: string, role: string, content: string, timestamp: string, task_id: number|null, entities: object|null}>>}
 */
export async function getChatHistory() {
	isChatServiceLoading = true
	try {
		const response = await api.get('/chat/history')
		return Array.isArray(response) ? response : []
	} catch (error) {
		throw {
			message: error?.message || 'Failed to fetch chat history',
			status: error?.status || 500,
			data: error?.data || null,
		}
	} finally {
		isChatServiceLoading = false
	}
}
