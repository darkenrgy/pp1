import api from './api.js'

/**
 * Normalize and rethrow API errors with a consistent shape.
 *
 * @param {any} error - Error thrown by API layer.
 * @param {string} fallbackMessage - Fallback error message.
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
 * Fetch tasks with optional filters.
 *
 * @param {{status?: string, priority?: string, date?: string}} [filters={}] - Task list filters.
 * @returns {Promise<Array<object>>} Array of task objects.
 */
export async function getTasks(filters = {}) {
	try {
		const params = {}

		if (filters.status) params.status = filters.status
		if (filters.priority) params.priority = filters.priority
		if (filters.date) params.date = filters.date

		const response = await api.get('/tasks', { params })
		return Array.isArray(response) ? response : []
	} catch (error) {
		handleServiceError(error, 'Failed to fetch tasks')
	}
}

/**
 * Fetch a single task by ID.
 *
 * @param {number|string} id - Task identifier.
 * @returns {Promise<object>} Task object.
 */
export async function getTask(id) {
	try {
		const response = await api.get(`/tasks/${id}`)
		return response
	} catch (error) {
		handleServiceError(error, 'Failed to fetch task')
	}
}

/**
 * Create a new task.
 *
 * @param {object} taskData - Task payload.
 * @returns {Promise<object>} Created task object.
 */
export async function createTask(taskData) {
	try {
		const response = await api.post('/tasks', taskData)
		return response
	} catch (error) {
		handleServiceError(error, 'Failed to create task')
	}
}

/**
 * Update an existing task.
 *
 * @param {number|string} id - Task identifier.
 * @param {object} updates - Partial task update payload.
 * @returns {Promise<object>} Updated task object.
 */
export async function updateTask(id, updates) {
	try {
		const response = await api.put(`/tasks/${id}`, updates)
		return response
	} catch (error) {
		handleServiceError(error, 'Failed to update task')
	}
}

/**
 * Delete a task.
 *
 * @param {number|string} id - Task identifier.
 * @returns {Promise<boolean>} True if deletion succeeded.
 */
export async function deleteTask(id) {
	try {
		await api.delete(`/tasks/${id}`)
		return true
	} catch (error) {
		handleServiceError(error, 'Failed to delete task')
	}
}

/**
 * Mark a task as completed.
 *
 * @param {number|string} id - Task identifier.
 * @returns {Promise<object>} Updated task object.
 */
export async function completeTask(id) {
	try {
		const response = await api.patch(`/tasks/${id}/complete`)
		return response
	} catch (error) {
		handleServiceError(error, 'Failed to complete task')
	}
}

/**
 * Import tasks from a CSV file.
 *
 * @param {File} file - CSV file selected by user.
 * @param {string} [userId='default_user'] - User identifier.
 * @returns {Promise<{imported: number, errors: Array<object>}>}
 */
export async function importTasksCsv(file, userId = 'default_user') {
	try {
		const formData = new FormData()
		formData.append('file', file)
		formData.append('user_id', userId)

		const response = await api.post('/tasks/import-csv', formData, {
			headers: {
				'Content-Type': 'multipart/form-data',
			},
		})
		return response
	} catch (error) {
		handleServiceError(error, 'Failed to import tasks')
	}
}
