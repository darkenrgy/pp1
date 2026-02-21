import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Mic, MicOff, Square } from 'lucide-react'

/**
 * Voice input component using Web Speech API.
 * Captures audio, transcribes to text, and sends to chat.
 *
 * @param {{onTranscription: (text: string) => void, disabled?: boolean}} props - Component props.
 * @returns {JSX.Element} Voice input component.
 */
export default function VoiceInput({ onTranscription = () => {}, disabled = false }) {
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [isSupported, setIsSupported] = useState(false)
  const recognitionRef = useRef(null)
  const audioContextRef = useRef(null)

  const playMicOnBeep = () => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext
      if (!AudioContext) return

      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContext()
      }

      const context = audioContextRef.current
      const oscillator = context.createOscillator()
      const gainNode = context.createGain()

      oscillator.type = 'sine'
      oscillator.frequency.value = 880
      gainNode.gain.value = 0.06

      oscillator.connect(gainNode)
      gainNode.connect(context.destination)

      oscillator.start()
      oscillator.stop(context.currentTime + 0.12)
    } catch (err) {
      console.warn('Unable to play mic sound:', err)
    }
  }

  // Initialize Web Speech API
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (SpeechRecognition) {
      setIsSupported(true)
      const recognition = new SpeechRecognition()

      // Configuration
      recognition.continuous = false
      recognition.interimResults = true
      recognition.language = 'en-US'

      // When speech is recognized
      recognition.onresult = (event) => {
        let interimTranscript = ''
        let finalTranscript = ''

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcriptSegment = event.results[i][0].transcript

          if (event.results[i].isFinal) {
            finalTranscript += transcriptSegment + ' '
          } else {
            interimTranscript += transcriptSegment
          }
        }

        // Show what user is saying
        setTranscript(interimTranscript || finalTranscript)

        // When speech ends, send complete text
        if (finalTranscript) {
          setErrorMessage('')
          onTranscription(finalTranscript.trim())
          setTranscript('')
        }
      }

      // Handle errors
      recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error)
        if (event.error === 'no-speech') {
          setErrorMessage('No speech detected. Try again and speak clearly after pressing the mic.')
        } else if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setErrorMessage('Microphone access is blocked. Allow mic permissions and retry.')
        } else {
          setErrorMessage('Speech recognition error. Please try again.')
        }
        setIsListening(false)
      }

      // When recognition ends
      recognition.onend = () => {
        setIsListening(false)
        setTranscript('')
      }

      recognitionRef.current = recognition
    } else {
      setIsSupported(false)
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort()
      }
    }
  }, [onTranscription])

  const handleStartListening = () => {
    if (!isSupported || !recognitionRef.current) return

    setIsListening(true)
    setTranscript('')
    setErrorMessage('')
    playMicOnBeep()
    recognitionRef.current.start()
  }

  const handleStopListening = () => {
    if (!recognitionRef.current) return
    recognitionRef.current.stop()
    setIsListening(false)
  }

  if (!isSupported) {
    return (
      <div className='rounded-lg border border-yellow-200 bg-yellow-50 p-2 text-xs text-yellow-700'>
        Voice input not supported in your browser. Use Chrome, Edge, or Safari.
      </div>
    )
  }

  return (
    <div className='flex flex-col gap-2'>
      <div className='flex gap-2'>
        <button
          type='button'
          onClick={isListening ? handleStopListening : handleStartListening}
          disabled={disabled}
          className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
            isListening
              ? 'bg-red-500 text-white hover:bg-red-600'
              : 'bg-blue-500 text-white hover:bg-blue-600 disabled:bg-gray-400'
          }`}
          title={isListening ? 'Stop listening' : 'Start voice input'}
        >
          {isListening ? <MicOff size={16} /> : <Mic size={16} />}
          <span>{isListening ? 'Listening...' : 'Speak'}</span>
        </button>

        {isListening && (
          <div className='inline-flex items-center animate-pulse'>
            <div className='flex gap-1'>
              <div className='h-2 w-2 rounded-full bg-red-500'></div>
              <div className='h-2 w-2 rounded-full bg-red-500 delay-100'></div>
              <div className='h-2 w-2 rounded-full bg-red-500 delay-200'></div>
            </div>
          </div>
        )}
      </div>

      {transcript && (
        <div className='rounded-lg border border-blue-200 bg-blue-50 p-2 text-sm text-blue-800'>
          <span className='font-medium'>You said:</span> "{transcript}"
        </div>
      )}

      {errorMessage && (
        <div className='rounded-lg border border-amber-200 bg-amber-50 p-2 text-sm text-amber-800'>
          {errorMessage}
        </div>
      )}

      <div className='text-xs text-gray-500'>
        💡 Say commands like: "Create a meeting with Alice tomorrow at 2pm" or "Show my schedule"
      </div>
    </div>
  )
}

VoiceInput.propTypes = {
  onTranscription: PropTypes.func,
  disabled: PropTypes.bool,
}
