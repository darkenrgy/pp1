import PropTypes from 'prop-types'
import { format } from 'date-fns'
import { Calendar, MapPin, Target, User, Zap } from 'lucide-react'

/**
 * Convert entity key to display label.
 *
 * @param {string} key - Entity field name.
 * @returns {string} Capitalized label.
 */
function toLabel(key) {
  return key.charAt(0).toUpperCase() + key.slice(1)
}

/**
 * Format datetime entity into a human-readable value.
 *
 * @param {string|Date} value - Datetime value.
 * @returns {string} Formatted date/time string.
 */
function formatDateTime(value) {
  if (!value) return ''

  const dateValue = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(dateValue.getTime())) return String(value)

  return format(dateValue, 'EEE, MMM d • h:mm a')
}

/**
 * Entity summary card showing NLP extracted attributes.
 *
 * @param {{
 * entities: {
 * action?: string,
 * datetime?: string|Date,
 * people?: string[],
 * location?: string,
 * priority?: 'high'|'normal'|'low'|string,
 * description?: string,
 * }
 * }} props - Component props.
 * @returns {JSX.Element|null} Entity card.
 */
export default function EntityCard({ entities }) {
  if (!entities || typeof entities !== 'object') {
    return null
  }

  const iconMap = {
    action: Zap,
    datetime: Calendar,
    people: User,
    location: MapPin,
    priority: Target,
  }

  const priorityTone = {
    high: 'text-danger-600 bg-danger-50 border-danger-100',
    normal: 'text-primary-700 bg-primary-50 border-primary-100',
    low: 'text-accent-700 bg-accent-50 border-accent-100',
  }

  const items = []

  if (entities.action) {
    items.push({ key: 'action', value: String(entities.action) })
  }

  if (entities.datetime) {
    items.push({ key: 'datetime', value: formatDateTime(entities.datetime) })
  }

  if (Array.isArray(entities.people) && entities.people.length > 0) {
    items.push({ key: 'people', value: entities.people.join(', ') })
  }

  if (entities.location) {
    items.push({ key: 'location', value: String(entities.location) })
  }

  if (entities.priority) {
    items.push({ key: 'priority', value: String(entities.priority).toLowerCase() })
  }

  if (entities.description) {
    items.push({ key: 'description', value: String(entities.description) })
  }

  if (items.length === 0) {
    return null
  }

  return (
    <section className='animate-fadeIn rounded-xl border border-slate-200 bg-white p-4 shadow-sm'>
      <h3 className='mb-3 text-sm font-semibold text-slate-800'>🧠 Extracted Entities</h3>

      <div className='grid grid-cols-1 gap-2 sm:grid-cols-2'>
        {items.map(({ key, value }) => {
          const Icon = iconMap[key]
          const isPriority = key === 'priority'
          const priorityClass = isPriority
            ? priorityTone[value] || priorityTone.normal
            : 'text-slate-700 bg-slate-50 border-slate-200'

          return (
            <div
              key={key}
              className={`rounded-lg border p-2 transition-all duration-200 ${priorityClass}`}
            >
              <div className='flex items-start gap-2'>
                {Icon ? <Icon size={16} className='mt-0.5 shrink-0' /> : null}
                <div className='min-w-0'>
                  <p className='text-xs font-semibold'>{toLabel(key)}</p>
                  <p className='break-words text-sm'>{value}</p>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

EntityCard.propTypes = {
  entities: PropTypes.shape({
    action: PropTypes.string,
    datetime: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    people: PropTypes.arrayOf(PropTypes.string),
    location: PropTypes.string,
    priority: PropTypes.string,
    description: PropTypes.string,
  }),
}
