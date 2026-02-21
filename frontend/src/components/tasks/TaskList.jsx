import { useEffect, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'

import TaskCard from './TaskCard.jsx'
import {
  completeTask as completeTaskApi,
  deleteTask as deleteTaskApi,
  getTasks as getTasksApi,
  importTasksCsv,
  updateTask as updateTaskApi,
} from '../../services/taskService.js'

const FILTERS = ['all', 'pending', 'completed']

/**
 * Convert priority label to numeric sort weight.
 *
 * @param {string} priority - Task priority.
 * @returns {number} Weight for sorting.
 */
function getPriorityWeight(priority) {
  const map = { high: 3, normal: 2, low: 1 }
  return map[String(priority || 'normal').toLowerCase()] || 2
}

/**
 * Task list with filter/sort controls and optimistic task actions.
 *
 * @param {{tasks: Array<object>, onTasksChange: (tasks: Array<object>) => void}} props - Component props.
 * @returns {JSX.Element} Task list component.
 */
export default function TaskList({ tasks, onTasksChange }) {
  const [filter, setFilter] = useState('all')
  const [sortBy, setSortBy] = useState('date')
  const [items, setItems] = useState(Array.isArray(tasks) ? tasks : [])
  const [importing, setImporting] = useState(false)
  const [importError, setImportError] = useState('')
  const [importResult, setImportResult] = useState(null)
  const [alertInfo, setAlertInfo] = useState(null)
  const fileInputRef = useRef(null)
  const audioContextRef = useRef(null)
  const alertStateRef = useRef({ taskId: null, endAt: null })
  const alertTimerRef = useRef(null)
  const alertIntervalRef = useRef(null)

  const ALERT_LEAD_MS = 2 * 60 * 1000
  const ALERT_DURATION_MS = 60 * 1000
  const ALERT_BEEP_INTERVAL_MS = 5000

  const playAlertBeep = () => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext
      if (!AudioContext) return

      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContext()
      }

      const context = audioContextRef.current
      const oscillator = context.createOscillator()
      const gainNode = context.createGain()

      oscillator.type = 'square'
      oscillator.frequency.value = 520
      gainNode.gain.value = 0.08

      oscillator.connect(gainNode)
      gainNode.connect(context.destination)

      oscillator.start()
      oscillator.stop(context.currentTime + 0.2)
    } catch (err) {
      console.warn('Unable to play alert sound:', err)
    }
  }

  const stopAlert = () => {
    if (alertTimerRef.current) {
      clearTimeout(alertTimerRef.current)
      alertTimerRef.current = null
    }
    if (alertIntervalRef.current) {
      clearInterval(alertIntervalRef.current)
      alertIntervalRef.current = null
    }
    alertStateRef.current = { taskId: null, endAt: null }
    setAlertInfo(null)
  }

  const startAlert = (task, endAt) => {
    stopAlert()
    alertStateRef.current = { taskId: task.id, endAt }
    setAlertInfo({ task, endAt })

    playAlertBeep()
    alertIntervalRef.current = setInterval(playAlertBeep, ALERT_BEEP_INTERVAL_MS)

    const duration = Math.max(endAt - Date.now(), 0)
    alertTimerRef.current = setTimeout(() => {
      stopAlert()
    }, duration)
  }

  useEffect(() => {
    setItems(Array.isArray(tasks) ? tasks : [])
  }, [tasks])

  useEffect(() => {
    const checkAlerts = () => {
      const now = Date.now()
      const candidates = items
        .filter((task) => task?.status === 'pending' && task?.datetime)
        .map((task) => ({
          ...task,
          __time: new Date(task.datetime).getTime(),
        }))
        .filter((task) => Number.isFinite(task.__time))
        .sort((a, b) => a.__time - b.__time)

      const active = candidates.find((task) => {
        const startAt = task.__time - ALERT_LEAD_MS
        const endAt = startAt + ALERT_DURATION_MS
        return now >= startAt && now <= endAt
      })

      if (!active) {
        if (alertStateRef.current.taskId) {
          stopAlert()
        }
        return
      }

      const startAt = active.__time - ALERT_LEAD_MS
      const endAt = startAt + ALERT_DURATION_MS
      const sameAlert =
        alertStateRef.current.taskId === active.id &&
        alertStateRef.current.endAt === endAt

      if (!sameAlert) {
        startAlert(active, endAt)
      }
    }

    checkAlerts()
    const interval = setInterval(checkAlerts, 10000)
    return () => {
      clearInterval(interval)
      stopAlert()
    }
  }, [items])

  const filteredAndSortedTasks = useMemo(() => {
    let next = [...items]

    if (filter !== 'all') {
      next = next.filter((task) => String(task.status || '').toLowerCase() === filter)
    }

    next.sort((a, b) => {
      if (sortBy === 'priority') {
        return getPriorityWeight(b.priority) - getPriorityWeight(a.priority)
      }

      if (sortBy === 'created') {
        const aTime = new Date(a.created_at || 0).getTime()
        const bTime = new Date(b.created_at || 0).getTime()
        return bTime - aTime
      }

      const aTime = a.datetime ? new Date(a.datetime).getTime() : Number.MAX_SAFE_INTEGER
      const bTime = b.datetime ? new Date(b.datetime).getTime() : Number.MAX_SAFE_INTEGER
      return aTime - bTime
    })

    return next
  }, [items, filter, sortBy])

  const commitItems = (nextItems) => {
    setItems(nextItems)
    onTasksChange(nextItems)
  }

  const handleUpdate = async (id, updates) => {
    const previous = items
    const optimistic = items.map((task) =>
      String(task.id) === String(id)
        ? {
            ...task,
            ...updates,
          }
        : task
    )

    commitItems(optimistic)

    try {
      const updated = await updateTaskApi(id, updates)
      const merged = optimistic.map((task) =>
        String(task.id) === String(id)
          ? {
              ...task,
              ...updated,
            }
          : task
      )
      commitItems(merged)
    } catch (error) {
      commitItems(previous)
      console.error(error)
    }
  }

  const handleDelete = async (id) => {
    const previous = items
    const optimistic = items.filter((task) => String(task.id) !== String(id))

    commitItems(optimistic)

    try {
      await deleteTaskApi(id)
    } catch (error) {
      commitItems(previous)
      console.error(error)
    }
  }

  const handleComplete = async (id) => {
    const previous = items
    const optimistic = items.map((task) =>
      String(task.id) === String(id)
        ? {
            ...task,
            status: 'completed',
            completed_at: new Date().toISOString(),
          }
        : task
    )

    commitItems(optimistic)

    try {
      const updated = await completeTaskApi(id)
      const merged = optimistic.map((task) =>
        String(task.id) === String(id)
          ? {
              ...task,
              ...updated,
            }
          : task
      )
      commitItems(merged)
    } catch (error) {
      commitItems(previous)
      console.error(error)
    }
  }

  const handleImportClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click()
    }
  }

  const handleImportChange = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    setImportError('')
    setImportResult(null)
    setImporting(true)

    try {
      const result = await importTasksCsv(file, 'default_user')
      const refreshed = await getTasksApi()
      commitItems(Array.isArray(refreshed) ? refreshed : [])
      setImportResult(result)
    } catch (error) {
      setImportError(error?.message || 'Failed to import CSV')
    } finally {
      setImporting(false)
      event.target.value = ''
    }
  }

  return (
    <section className='flex h-full min-h-0 flex-col rounded-2xl border border-slate-200 bg-white shadow-sm'>
      <header className='sticky top-0 z-10 flex flex-col gap-3 border-b border-slate-200 bg-white/95 p-4 backdrop-blur sm:flex-row sm:items-center sm:justify-between'>
        <div className='flex flex-wrap gap-1.5'>
          {FILTERS.map((item) => {
            const active = filter === item
            return (
              <button
                key={item}
                type='button'
                onClick={() => setFilter(item)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all duration-200 ${
                  active
                    ? 'bg-primary-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {item.charAt(0).toUpperCase() + item.slice(1)}
              </button>
            )
          })}
        </div>

        <div className='flex flex-wrap items-center gap-2'>
          <label className='inline-flex items-center gap-2 text-xs text-slate-600'>
            <span>Sort</span>
            <select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
              className='rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-700 outline-none transition-colors focus:border-primary-400'
            >
              <option value='date'>By Date</option>
              <option value='priority'>By Priority</option>
              <option value='created'>By Created</option>
            </select>
          </label>

          <input
            ref={fileInputRef}
            type='file'
            accept='.csv,text/csv'
            onChange={handleImportChange}
            className='hidden'
            disabled={importing}
          />
          <button
            type='button'
            onClick={handleImportClick}
            disabled={importing}
            className='rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60'
          >
            {importing ? 'Importing...' : 'Import CSV'}
          </button>
        </div>
      </header>

      {importError && (
        <div className='mx-4 mt-3 rounded-md border border-red-200 bg-red-50 p-2 text-xs text-red-700'>
          {importError}
        </div>
      )}

      {importResult && (
        <div className='mx-4 mt-3 rounded-md border border-emerald-200 bg-emerald-50 p-2 text-xs text-emerald-800'>
          Imported {importResult.imported} tasks.
          {importResult.errors?.length ? ` ${importResult.errors.length} row(s) had issues.` : ''}
        </div>
      )}

      {alertInfo && (
        <div className='mx-4 mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-800'>
          <div>
            <strong className='mr-1'>Upcoming task alert:</strong>
            {alertInfo.task?.description || 'Task'} starts soon.
          </div>
          <button
            type='button'
            onClick={stopAlert}
            className='rounded-md border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-red-700 transition hover:bg-red-100'
          >
            I'm ready
          </button>
        </div>
      )}

      <div className='flex-1 space-y-3 overflow-y-auto p-3 scroll-smooth sm:p-4'>
        {filteredAndSortedTasks.length === 0 ? (
          <div className='rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600'>
            No tasks yet. Start by chatting with the assistant!
          </div>
        ) : (
          filteredAndSortedTasks.map((task) => (
            <div key={task.id} className='animate-fadeIn'>
              <TaskCard
                task={task}
                onUpdate={handleUpdate}
                onDelete={handleDelete}
                onComplete={handleComplete}
              />
            </div>
          ))
        )}
      </div>
    </section>
  )
}

TaskList.propTypes = {
  tasks: PropTypes.arrayOf(PropTypes.object).isRequired,
  onTasksChange: PropTypes.func.isRequired,
}
