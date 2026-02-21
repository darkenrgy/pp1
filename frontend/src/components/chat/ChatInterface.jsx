import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'

import { sendMessage as sendMessageApi } from '../../services/chatService.js'
import VoiceInput from './VoiceInput.jsx'
import MessageBubble from './MessageBubble.jsx'
import MessageInput from './MessageInput.jsx'
import TypingIndicator from './TypingIndicator.jsx'

/**
 * Main chat interface for SmartTask AI.
 *
 * Responsibilities:
 * - Render conversation history
 * - Handle sending messages and receiving AI responses
 * - Show loading/typing feedback
 * - Notify parent when a task is created from chat
 *
 * @param {{
 * onTaskCreated?: (task: object) => void,
 * welcomeMessage?: string,
 * examplePrompts?: string[],
 * placeholderText?: string,
 * }} props - Component props.
 * @returns {JSX.Element} Chat interface component.
 */
export default function ChatInterface({
  onTaskCreated = () => {},
  welcomeMessage = "👋 Hi! I'm SmartTask AI. Tell me what you need to do!",
  examplePrompts = [],
  placeholderText = '',
}) {
  const [messages, setMessages] = useState(() => [
    {
      id: 'welcome-assistant-message',
      role: 'assistant',
      content: welcomeMessage || "👋 Hi! I'm SmartTask AI. Tell me what you need to do!",
      timestamp: new Date().toISOString(),
      examples: Array.isArray(examplePrompts) ? examplePrompts : [],
      entities: null,
      task: null,
    },
  ])
  const [loading, setLoading] = useState(false)

  const messagesContainerRef = useRef(null)
  const bottomRef = useRef(null)
  const pendingVoiceRef = useRef(false)

  const speakText = (text) => {
    const trimmed = String(text || '').trim()
    if (!trimmed) return
    if (!('speechSynthesis' in window)) return

    try {
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(trimmed)
      const voices = window.speechSynthesis.getVoices()
      const femaleVoice = voices.find((voice) => {
        const name = String(voice?.name || '').toLowerCase()
        const femaleHints = [
          'female',
          'woman',
          'zira',
          'samantha',
          'victoria',
          'karen',
          'moira',
          'ava',
          'aria',
        ]
        return femaleHints.some((hint) => name.includes(hint))
      })

      if (femaleVoice) {
        utterance.voice = femaleVoice
      }

      utterance.rate = 1
      utterance.pitch = 1
      window.speechSynthesis.speak(utterance)
    } catch (err) {
      console.warn('Speech synthesis failed:', err)
    }
  }

  // Keep the latest message visible whenever messages or loading state changes.
  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' })
      return
    }

    // Fallback scrolling strategy when bottom anchor is unavailable.
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTo({
        top: messagesContainerRef.current.scrollHeight,
        behavior: 'smooth',
      })
    }
  }, [messages, loading])

  useEffect(() => {
    setMessages((prev) => {
      if (!Array.isArray(prev) || prev.length === 0) return prev
      const first = prev[0]
      if (first?.id !== 'welcome-assistant-message') return prev

      const updatedFirst = {
        ...first,
        content: welcomeMessage || "👋 Hi! I'm SmartTask AI. Tell me what you need to do!",
        examples: Array.isArray(examplePrompts) ? examplePrompts : [],
      }

      return [updatedFirst, ...prev.slice(1)]
    })
  }, [welcomeMessage, examplePrompts])

  /**
   * Send user text to backend and append both user and assistant messages.
   *
   * @param {string} text - User-entered message.
   * @returns {Promise<void>}
   */
  const handleSendMessage = async (text) => {
    if (!text?.trim() || loading) return

    const userMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
      entities: null,
      task: null,
    }

    // Optimistically add user message for immediate UI feedback.
    setMessages((prev) => [...prev, userMessage])
    setLoading(true)

    try {
      const response = await sendMessageApi(text)

      const assistantMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: response?.message || 'I processed your message.',
        timestamp: new Date().toISOString(),
        entities: response?.entities || null,
        task: response?.task || null,
      }

      setMessages((prev) => [...prev, assistantMessage])

      if (pendingVoiceRef.current) {
        speakText(assistantMessage.content)
        pendingVoiceRef.current = false
      }

      // Notify parent if backend created a task from this conversation.
      if (response?.task) {
        // Show calendar sync notification if enabled
        if (response.task.google_calendar_event_id) {
          speakText(`Great! I've added "${response.task.description}" to your calendar.`)
        }
        onTaskCreated(response.task)
      }
    } catch (error) {
      const friendlyError =
        error?.message ||
        "I couldn't process that right now. Please try again in a moment."

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-error-${Date.now()}`,
          role: 'assistant',
          content: `⚠️ ${friendlyError}`,
          timestamp: new Date().toISOString(),
          entities: null,
          task: null,
        },
      ])

      if (pendingVoiceRef.current) {
        speakText(`Sorry, ${friendlyError}`)
        pendingVoiceRef.current = false
      }
    } finally {
      setLoading(false)
    }
  }

  /**
   * Handle voice transcription from VoiceInput component.
   *
   * @param {string} transcribedText - Text from voice recognition.
   * @returns {Promise<void>}
   */
  const handleVoiceTranscription = async (transcribedText) => {
    if (!transcribedText?.trim()) return
    pendingVoiceRef.current = true
    await handleSendMessage(transcribedText)
  }

  return (
    <div className='flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white'>
      <div
        ref={messagesContainerRef}
        className='flex-1 space-y-3 overflow-y-auto p-3 scroll-smooth sm:p-4'
      >
        {messages.map((message) => (
          <div key={message.id} className='space-y-2'>
            <MessageBubble message={message} />

            {message?.examples?.length > 0 && (
              <div className='ml-2 flex flex-wrap gap-2 sm:ml-4'>
                {message.examples.map((example, idx) => (
                  <button
                    key={`${message.id}-example-${idx}`}
                    type='button'
                    onClick={() => handleSendMessage(example)}
                    disabled={loading}
                    className='rounded-full border border-slate-300 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 transition-all hover:-translate-y-0.5 hover:bg-white hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-60'
                  >
                    {example}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}

        {loading && <TypingIndicator />}
        <div ref={bottomRef} />
      </div>

      <div className='border-t border-slate-200 bg-white p-3 sm:p-4 space-y-3'>
        <VoiceInput onTranscription={handleVoiceTranscription} disabled={loading} />
        <MessageInput
          onSend={handleSendMessage}
          disabled={loading}
          placeholder={placeholderText}
        />
      </div>
    </div>
  )
}

ChatInterface.propTypes = {
  onTaskCreated: PropTypes.func,
  welcomeMessage: PropTypes.string,
  examplePrompts: PropTypes.arrayOf(PropTypes.string),
  placeholderText: PropTypes.string,
}
