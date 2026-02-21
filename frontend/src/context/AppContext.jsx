import { createContext, useContext, useEffect, useState } from 'react'
import PropTypes from 'prop-types'

import { getTasks } from '../services/taskService.js'
import { getInsights } from '../services/insightsService.js'

/**
 * Global app context for SmartTask AI frontend state.
 */
const AppContext = createContext(undefined)

/**
 * App context provider that manages shared state and actions.
 *
 * @param {{children: import('react').ReactNode}} props - Component props.
 * @returns {JSX.Element} Provider wrapper.
 */
export function AppProvider({ children }) {
	const [tasks, setTasks] = useState([])
	const [insights, setInsights] = useState([])
	const [loading, setLoading] = useState(false)
	const [error, setError] = useState(null)

	/**
	 * Fetch latest tasks from API and update state.
	 *
	 * @returns {Promise<Array<object>>} Updated task list.
	 */
	const refreshTasks = async () => {
		setLoading(true)
		setError(null)
		try {
			const data = await getTasks()
			setTasks(Array.isArray(data) ? data : [])
			return Array.isArray(data) ? data : []
		} catch (err) {
			const message = err?.message || 'Failed to refresh tasks'
			setError(message)
			throw err
		} finally {
			setLoading(false)
		}
	}

	/**
	 * Fetch latest insights from API and update state.
	 *
	 * @returns {Promise<Array<object>>} Updated insights list.
	 */
	const refreshInsights = async () => {
		setLoading(true)
		setError(null)
		try {
			const data = await getInsights()
			setInsights(Array.isArray(data) ? data : [])
			return Array.isArray(data) ? data : []
		} catch (err) {
			const message = err?.message || 'Failed to refresh insights'
			setError(message)
			throw err
		} finally {
			setLoading(false)
		}
	}

	/**
	 * Add a new task to local state.
	 *
	 * @param {object} task - Task object to append.
	 */
	const addTask = (task) => {
		setTasks((prev) => [task, ...prev])
	}

	/**
	 * Update an existing task in local state.
	 *
	 * @param {number|string} id - Task identifier.
	 * @param {object} updates - Partial task fields.
	 */
	const updateTask = (id, updates) => {
		setTasks((prev) =>
			prev.map((task) =>
				String(task.id) === String(id)
					? {
							...task,
							...updates,
						}
					: task
			)
		)
	}

	/**
	 * Remove a task from local state.
	 *
	 * @param {number|string} id - Task identifier.
	 */
	const removeTask = (id) => {
		setTasks((prev) => prev.filter((task) => String(task.id) !== String(id)))
	}

	useEffect(() => {
		let isMounted = true

		const loadInitialData = async () => {
			setLoading(true)
			setError(null)
			try {
				const [taskData, insightData] = await Promise.all([getTasks(), getInsights()])
				if (!isMounted) return

				setTasks(Array.isArray(taskData) ? taskData : [])
				setInsights(Array.isArray(insightData) ? insightData : [])
			} catch (err) {
				if (!isMounted) return
				setError(err?.message || 'Failed to load initial data')
			} finally {
				if (isMounted) setLoading(false)
			}
		}

		loadInitialData()

		return () => {
			isMounted = false
		}
	}, [])

	const value = {
		tasks,
		insights,
		loading,
		error,
		refreshTasks,
		refreshInsights,
		addTask,
		updateTask,
		removeTask,
	}

	return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

AppProvider.propTypes = {
	children: PropTypes.node.isRequired,
}

/**
 * Access global SmartTask app context.
 *
 * @returns {{
 * tasks: Array<object>,
 * insights: Array<object>,
 * loading: boolean,
 * error: string | null,
 * refreshTasks: () => Promise<Array<object>>,
 * refreshInsights: () => Promise<Array<object>>,
 * addTask: (task: object) => void,
 * updateTask: (id: number | string, updates: object) => void,
 * removeTask: (id: number | string) => void,
 * }} Context value.
 */
export function useApp() {
	const context = useContext(AppContext)

	if (!context) {
		throw new Error('useApp must be used within an AppProvider')
	}

	return context
}
