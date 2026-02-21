import { useState } from 'react'
import PropTypes from 'prop-types'
import { format, formatDistanceToNow } from 'date-fns'
import { Bot, User } from 'lucide-react'

/**
 * Compact entity display for extracted NLP entities.
 *
 * @param {{entities: object}} props - Entity card props.
 * @returns {JSX.Element|null} Rendered entity card.
 */
function EntityCard({ entities }) {
  if (!entities || typeof entities !== 'object') {
    return null
  }

  const chips = []

  if (entities.action) chips.push(`Action: ${entities.action}`)
  if (entities.priority) chips.push(`Priority: ${entities.priority}`)
  if (entities.location) chips.push(`Location: ${entities.location}`)
  if (Array.isArray(entities.people) && entities.people.length > 0) {
    chips.push(`People: ${entities.people.join(', ')}`)
  }
  if (entities.datetime) chips.push('Date/Time detected')

  if (chips.length === 0) {
    return null
  }

  return (
    <div className='mt-2 rounded-lg border border-slate-200 bg-white/70 p-2'>
      <p className='mb-1 text-xs font-semibold text-slate-600'>Detected entities</p>
      <div className='flex flex-wrap gap-1'>
        {chips.map((chip) => (
          <span
            key={chip}
            className='rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700'
          >
            {chip}
          </span>
        ))}
      </div>
    </div>
  )
}

EntityCard.propTypes = {
  entities: PropTypes.object,
}

/**
 * Chat message bubble with role-based styling.
 *
 * @param {{
 * message: {
 * role: 'user' | 'assistant',
 * content: string,
 * timestamp?: string,
 * entities?: object,
 * task?: object | null,
 * }
 * }} props - Component props.
 * @returns {JSX.Element} Message bubble.
 */
export default function MessageBubble({ message }) {
  const [logoLoadError, setLogoLoadError] = useState(false)
  const isUser = message.role === 'user'

  const wrapperAlignment = isUser ? 'justify-end' : 'justify-start'
  const bubbleStyle = isUser
    ? 'bg-primary-600 text-white rounded-br-sm'
    : 'bg-slate-100 text-slate-900 rounded-bl-sm'
  const avatarStyle = isUser
    ? 'bg-primary-100 text-primary-700'
    : 'bg-secondary-100 text-secondary-700'

  const parsedTimestamp = message.timestamp ? new Date(message.timestamp) : null
  const timestampText =
    parsedTimestamp && !Number.isNaN(parsedTimestamp.getTime())
      ? `${format(parsedTimestamp, 'MMM d, h:mm a')} • ${formatDistanceToNow(parsedTimestamp, { addSuffix: true })}`
      : null

  return (
    <div className={`flex w-full ${wrapperAlignment} animate-fadeIn`}> 
      <div className={`flex max-w-[92%] items-start gap-2 sm:max-w-[75%] ${isUser ? 'flex-row-reverse' : ''}`}>
        <div className={`mt-1 rounded-full p-2 ${avatarStyle}`}>
          {isUser ? (
            <User size={16} />
          ) : logoLoadError ? (
            <Bot size={16} />
          ) : (
            <img
              src='/dark-energy-logo.png'
              alt='Assistant logo'
              className='h-4 w-4 rounded-full object-cover'
              onError={() => setLogoLoadError(true)}
            />
          )}
        </div>

        <div className='flex min-w-0 flex-col'>
          <div className={`rounded-2xl px-4 py-3 shadow-sm ${bubbleStyle}`}>
            <p className='whitespace-pre-wrap break-words text-sm leading-relaxed'>{message.content}</p>
          </div>

          {timestampText && (
            <p className={`mt-1 text-[11px] text-slate-500 ${isUser ? 'text-right' : 'text-left'}`}>
              {timestampText}
            </p>
          )}

          {!isUser && message.entities && <EntityCard entities={message.entities} />}

          {!isUser && message.task && (
            <div className='mt-2 rounded-lg border border-accent-100 bg-accent-50 p-2 text-xs text-slate-700'>
              <p className='font-semibold text-accent-700'>Task preview</p>
              <p className='mt-1 line-clamp-2'>{message.task.description || 'New task created'}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

MessageBubble.propTypes = {
  message: PropTypes.shape({
    role: PropTypes.oneOf(['user', 'assistant']).isRequired,
    content: PropTypes.string.isRequired,
    timestamp: PropTypes.string,
    entities: PropTypes.object,
    task: PropTypes.object,
  }).isRequired,
}
