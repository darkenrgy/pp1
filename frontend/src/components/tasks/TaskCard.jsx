import { useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Pencil,
  Trash2,
  Users,
  Zap,
} from 'lucide-react'
import { format, formatDistanceToNow, isToday, isTomorrow } from 'date-fns'
import { downloadTaskIcs, getGoogleCalendarUrl } from '../../utils/calendar.js'

/**
 * Build initials from a person name.
 *
 * @param {string} name - Person name.
 * @returns {string} Initials.
 */
function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0][0].toUpperCase()

  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

/**
 * Format task datetime in a friendly style.
 *
 * Examples:
 * - Today at 3:00 PM (in 2 hours)
 * - Tomorrow at 3:00 PM
 * - Mon, Mar 4 at 9:30 AM (in 5 days)
 *
 * @param {string|Date|null|undefined} value - Datetime value.
 * @returns {string|null} Formatted value.
 */
function formatTaskDateTime(value) {
  if (!value) return null

  const dateValue = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(dateValue.getTime())) return null

  const relative = formatDistanceToNow(dateValue, { addSuffix: true })

  if (isToday(dateValue)) {
    return `Today at ${format(dateValue, 'h:mm a')} (${relative})`
  }

  if (isTomorrow(dateValue)) {
    return `Tomorrow at ${format(dateValue, 'h:mm a')}`
  }

  return `${format(dateValue, 'EEE, MMM d')} at ${format(dateValue, 'h:mm a')} (${relative})`
}

/**
 * Task card with completion controls and quick actions.
 *
 * @param {{
 * task: object,
 * onUpdate: (id: number|string, updates: object) => void,
 * onDelete: (id: number|string) => void,
 * onComplete: (id: number|string) => void,
 * }} props - Component props.
 * @returns {JSX.Element} Task card.
 */
export default function TaskCard({ task, onUpdate, onDelete, onComplete }) {
  const [isExpanded, setIsExpanded] = useState(false)

  const isCompleted = task?.status === 'completed'

  const priority = String(task?.priority || 'normal').toLowerCase()

  const priorityStyles = {
    high: {
      border: 'border-l-danger-500',
      badge: 'bg-danger-50 text-danger-700 border-danger-100',
      label: 'High',
    },
    normal: {
      border: 'border-l-yellow-500',
      badge: 'bg-yellow-50 text-yellow-700 border-yellow-200',
      label: 'Normal',
    },
    low: {
      border: 'border-l-accent-500',
      badge: 'bg-accent-50 text-accent-700 border-accent-100',
      label: 'Low',
    },
  }

  const tone = priorityStyles[priority] || priorityStyles.normal

  const formattedDate = useMemo(
    () => formatTaskDateTime(task?.datetime),
    [task?.datetime]
  )

  const people = Array.isArray(task?.people) ? task.people : []
  const googleCalendarUrl = useMemo(() => getGoogleCalendarUrl(task), [task])

  const handleToggleComplete = () => {
    if (!isCompleted) {
      onComplete(task.id)
      return
    }

    onUpdate(task.id, { status: 'pending', completed_at: null })
  }

  const handleEdit = () => {
    const nextDescription = window.prompt('Edit task description', task.description || '')
    if (nextDescription === null) return

    const trimmed = nextDescription.trim()
    if (!trimmed) return

    onUpdate(task.id, { description: trimmed })
  }

  const handleGoogleCalendar = () => {
    if (!googleCalendarUrl) return
    window.open(googleCalendarUrl, '_blank', 'noopener,noreferrer')
  }

  const handleDownloadIcs = () => {
    downloadTaskIcs(task)
  }

  return (
    <article
      className={`rounded-xl border border-slate-200 border-l-4 bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${tone.border}`}
    >
      <div className='flex items-start gap-3'>
        <button
          type='button'
          onClick={handleToggleComplete}
          className={`mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded border transition-colors ${
            isCompleted
              ? 'border-accent-500 bg-accent-500 text-white'
              : 'border-slate-300 bg-white text-transparent hover:border-accent-500'
          }`}
          aria-label={isCompleted ? 'Mark task as pending' : 'Mark task as completed'}
        >
          <Check size={13} />
        </button>

        <div className='min-w-0 flex-1'>
          <div className='flex flex-wrap items-center gap-2'>
            {task?.action ? (
              <span className='inline-flex items-center gap-1 rounded-full bg-primary-50 px-2 py-0.5 text-xs text-primary-700'>
                <Zap size={12} />
                <span>{task.action}</span>
              </span>
            ) : null}

            {task?.task_type && task.task_type !== 'other' ? (
              <span className='inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 border border-blue-100'>
                {task.task_type.charAt(0).toUpperCase() + task.task_type.slice(1)}
              </span>
            ) : null}

            <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${tone.badge}`}>
              {tone.label}
            </span>
          </div>

          <p
            className={`mt-2 break-words text-sm text-slate-800 ${
              isCompleted ? 'text-slate-500 line-through' : ''
            }`}
          >
            {task?.description || 'Untitled task'}
          </p>

          {formattedDate ? (
            <p className='mt-2 text-xs text-slate-500'>{formattedDate}</p>
          ) : null}

          {formattedDate ? (
            <div className='mt-2 flex flex-wrap items-center gap-2'>
              <button
                type='button'
                onClick={handleGoogleCalendar}
                className='inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-medium text-blue-700 transition hover:bg-blue-100'
              >
                <ExternalLink size={12} />
                Google Calendar
              </button>
              <button
                type='button'
                onClick={handleDownloadIcs}
                className='inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:bg-slate-50'
              >
                <Download size={12} />
                Download ICS
              </button>
              {task?.google_calendar_event_id && (
                <span
                  title={`Synced to Google Calendar (${task.google_calendar_event_id})`}
                  className='inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700'
                >
                  <Check size={12} />
                  Calendar Synced
                </span>
              )}
            </div>
          ) : (
            <div className='mt-2 inline-flex items-center gap-1 text-[11px] text-slate-500'>
              <Calendar size={12} />
              Add a date/time to enable calendar integration
            </div>
          )}

          {people.length > 0 ? (
            <div className='mt-3 flex flex-wrap items-center gap-2'>
              <span className='inline-flex items-center text-xs text-slate-500'>
                <Users size={12} className='mr-1' />
                People
              </span>

              <div className='flex flex-wrap gap-1.5'>
                {people.map((person) => (
                  <span
                    key={`${task.id}-${person}`}
                    title={person}
                    className='inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-secondary-100 px-1.5 text-[11px] font-semibold text-secondary-700'
                  >
                    {getInitials(person)}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <div className='ml-2 flex items-center gap-1'>
          <button
            type='button'
            onClick={handleEdit}
            className='rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700'
            aria-label='Edit task'
          >
            <Pencil size={16} />
          </button>
          <button
            type='button'
            onClick={() => onDelete(task.id)}
            className='rounded-md p-1.5 text-slate-500 transition-colors hover:bg-danger-50 hover:text-danger-700'
            aria-label='Delete task'
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      {(task?.notes || task?.category || task?.location) && (
        <div className='mt-3 border-t border-slate-100 pt-3'>
          <button
            type='button'
            onClick={() => setIsExpanded((prev) => !prev)}
            className='inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-800'
          >
            {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            {isExpanded ? 'Hide details' : 'Show details'}
          </button>

          {isExpanded && (
            <div className='mt-2 space-y-1 text-xs text-slate-600'>
              {task?.category ? <p>Category: {task.category}</p> : null}
              {task?.location ? <p>Location: {task.location}</p> : null}
              {task?.notes ? <p>Notes: {task.notes}</p> : null}
            </div>
          )}
        </div>
      )}
    </article>
  )
}

TaskCard.propTypes = {
  task: PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    description: PropTypes.string,
    action: PropTypes.string,
    datetime: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    people: PropTypes.arrayOf(PropTypes.string),
    priority: PropTypes.string,
    status: PropTypes.string,
    notes: PropTypes.string,
    category: PropTypes.string,
    location: PropTypes.string,
  }).isRequired,
  onUpdate: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
  onComplete: PropTypes.func.isRequired,
}
