import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Send } from 'lucide-react'

/**
 * Chat message input with auto-resize textarea and keyboard shortcuts.
 *
 * @param {{
 * onSend: (text: string) => void | Promise<void>,
 * disabled?: boolean,
 * placeholder?: string,
 * }} props - Component props.
 * @returns {JSX.Element} Message input component.
 */
export default function MessageInput({ onSend, disabled = false, placeholder = '' }) {
  const [input, setInput] = useState('')
  const textareaRef = useRef(null)

  const resizeTextarea = () => {
    const textarea = textareaRef.current
    if (!textarea) return

    textarea.style.height = 'auto'
    textarea.style.height = `${Math.min(textarea.scrollHeight, 180)}px`
  }

  useEffect(() => {
    resizeTextarea()
  }, [input])

  useEffect(() => {
    if (!disabled) {
      textareaRef.current?.focus()
    }
  }, [disabled])

  const submitMessage = async () => {
    const trimmed = input.trim()
    if (!trimmed || disabled) return

    await Promise.resolve(onSend(trimmed))
    setInput('')

    requestAnimationFrame(() => {
      resizeTextarea()
      textareaRef.current?.focus()
    })
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      submitMessage()
    }
  }

  return (
    <div className='sticky bottom-0 z-10 border-t border-slate-200 bg-white/95 px-3 py-3 shadow-[0_-4px_16px_rgba(15,23,42,0.06)] backdrop-blur sm:px-4'>
      <div className='mx-auto flex w-full max-w-4xl items-end gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm transition-all duration-200 focus-within:border-primary-400 focus-within:ring-2 focus-within:ring-primary-100'>
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder || 'Type your message...'}
          disabled={disabled}
          rows={1}
          className='max-h-[180px] min-h-[42px] flex-1 resize-none overflow-y-auto rounded-xl border-0 bg-transparent px-2 py-2 text-sm text-slate-800 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed disabled:opacity-60'
        />

        <button
          type='button'
          onClick={submitMessage}
          disabled={disabled || input.trim().length === 0}
          className='inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary-600 text-white transition-all duration-200 hover:bg-primary-700 disabled:cursor-not-allowed disabled:bg-slate-300'
          aria-label='Send message'
        >
          <Send size={18} />
        </button>
      </div>
    </div>
  )
}

MessageInput.propTypes = {
  onSend: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  placeholder: PropTypes.string,
}
