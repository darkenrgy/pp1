import { useState } from 'react'
import PropTypes from 'prop-types'

import { createTask } from '../../services/taskService.js'

/**
 * Task type options with icons and labels.
 */
const TASK_TYPES = [
  { value: 'call', label: '📞 Call', icon: '📞' },
  { value: 'meeting', label: '📋 Meeting', icon: '📋' },
  { value: 'conference', label: '🎤 Conference', icon: '🎤' },
  { value: 'visit', label: '🚗 Visit', icon: '🚗' },
  { value: 'dinner', label: '🍽️ Dinner', icon: '🍽️' },
  { value: 'lunch', label: '🍽️ Lunch', icon: '🍽️' },
  { value: 'email', label: '📧 Email', icon: '📧' },
  { value: 'work', label: '💼 Work', icon: '💼' },
  { value: 'personal', label: '👤 Personal', icon: '👤' },
  { value: 'shopping', label: '🛒 Shopping', icon: '🛒' },
  { value: 'travel', label: '✈️ Travel', icon: '✈️' },
  { value: 'health', label: '🏥 Health', icon: '🏥' },
  { value: 'other', label: '📌 Other', icon: '📌' },
]

/**
 * Form for creating a new task with type and email reminder options.
 *
 * @param {{onTaskCreated?: (task: object) => void, onClose?: () => void}} props - Component props.
 * @returns {JSX.Element} Task form component.
 */
export default function TaskForm({ onTaskCreated = () => {}, onClose = () => {} }) {
  const [description, setDescription] = useState('')
  const [taskType, setTaskType] = useState('other')
  const [priority, setPriority] = useState('normal')
  const [datetime, setDatetime] = useState('')
  const [location, setLocation] = useState('')
  const [emailReminder, setEmailReminder] = useState(false)
  const [emailAddress, setEmailAddress] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      if (!description.trim()) {
        throw new Error('Task description is required')
      }

      const taskData = {
        description: description.trim(),
        task_type: taskType,
        priority: priority,
        status: 'pending',
        user_id: 'default_user',
      }

      if (datetime) {
        taskData.datetime = new Date(datetime).toISOString()
      }

      if (location.trim()) {
        taskData.location = location.trim()
      }

      if (emailReminder && emailAddress.trim()) {
        taskData.email_reminder = true
        taskData.email_address = emailAddress.trim()
      }

      const createdTask = await createTask(taskData)

      // Reset form
      setDescription('')
      setTaskType('other')
      setPriority('normal')
      setDatetime('')
      setLocation('')
      setEmailReminder(false)
      setEmailAddress('')

      onTaskCreated(createdTask)
      onClose()
    } catch (err) {
      setError(err?.message || 'Failed to create task')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className='rounded-lg border border-slate-200 bg-white p-4 sm:p-6'>
      <h2 className='mb-4 text-xl font-bold text-slate-900'>Create New Task</h2>

      {error && (
        <div className='mb-4 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-700'>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className='space-y-4'>
        {/* Description */}
        <div>
          <label className='block text-sm font-medium text-slate-700 mb-1'>
            Task Description *
          </label>
          <input
            type='text'
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder='e.g., Schedule meeting with Alice'
            className='w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500'
            disabled={loading}
          />
        </div>

        {/* Task Type */}
        <div>
          <label className='block text-sm font-medium text-slate-700 mb-2'>
            Task Type
          </label>
          <div className='grid grid-cols-3 gap-2 sm:grid-cols-4'>
            {TASK_TYPES.map((type) => (
              <button
                key={type.value}
                type='button'
                onClick={() => setTaskType(type.value)}
                disabled={loading}
                className={`rounded-lg border px-2 py-2 text-center text-xs font-medium transition ${
                  taskType === type.value
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'
                }`}
              >
                <span className='block text-lg mb-0.5'>{type.icon}</span>
                <span className='text-xs'>{type.label.split(' ')[1]}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Priority */}
        <div>
          <label className='block text-sm font-medium text-slate-700 mb-1'>
            Priority
          </label>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className='w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500'
            disabled={loading}
          >
            <option value='low'>Low</option>
            <option value='normal'>Normal</option>
            <option value='high'>High</option>
          </select>
        </div>

        {/* Date & Time */}
        <div>
          <label className='block text-sm font-medium text-slate-700 mb-1'>
            Due Date & Time
          </label>
          <input
            type='datetime-local'
            value={datetime}
            onChange={(e) => setDatetime(e.target.value)}
            className='w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500'
            disabled={loading}
          />
        </div>

        {/* Location */}
        <div>
          <label className='block text-sm font-medium text-slate-700 mb-1'>
            Location
          </label>
          <input
            type='text'
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder='e.g., Conference Room A'
            className='w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500'
            disabled={loading}
          />
        </div>

        {/* Email Reminder */}
        <div className='border-t border-slate-200 pt-4'>
          <div className='flex items-center space-x-3'>
            <input
              type='checkbox'
              id='email-reminder'
              checked={emailReminder}
              onChange={(e) => setEmailReminder(e.target.checked)}
              className='h-4 w-4 rounded border-slate-300 text-blue-600 cursor-pointer'
              disabled={loading}
            />
            <label htmlFor='email-reminder' className='text-sm font-medium text-slate-700 cursor-pointer'>
              Send email reminder
            </label>
          </div>

          {emailReminder && (
            <div className='mt-3'>
              <label className='block text-sm font-medium text-slate-700 mb-1'>
                Email Address
              </label>
              <input
                type='email'
                value={emailAddress}
                onChange={(e) => setEmailAddress(e.target.value)}
                placeholder='your@example.com'
                className='w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500'
                disabled={loading}
              />
            </div>
          )}
        </div>

        {/* Form Actions */}
        <div className='flex gap-3 pt-4'>
          <button
            type='submit'
            disabled={loading || !description.trim()}
            className='flex-1 rounded-md bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:bg-slate-400 disabled:cursor-not-allowed transition'
          >
            {loading ? 'Creating...' : 'Create Task'}
          </button>
          <button
            type='button'
            onClick={onClose}
            disabled={loading}
            className='rounded-md border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed transition'
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}

TaskForm.propTypes = {
  onTaskCreated: PropTypes.func,
  onClose: PropTypes.func,
}
