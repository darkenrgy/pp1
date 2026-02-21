/**
 * Animated typing indicator shown while assistant response is loading.
 *
 * @returns {JSX.Element} Typing indicator bubble.
 */
export default function TypingIndicator() {
  return (
    <div className='flex w-full justify-start animate-fadeIn'>
      <div className='rounded-2xl rounded-bl-sm bg-slate-100 px-3 py-2 shadow-sm'>
        <div className='flex items-center gap-1.5'>
          <span
            className='h-1.5 w-1.5 rounded-full bg-slate-500 animate-bounce'
            style={{ animationDelay: '0ms', animationDuration: '900ms' }}
          />
          <span
            className='h-1.5 w-1.5 rounded-full bg-slate-500 animate-bounce'
            style={{ animationDelay: '150ms', animationDuration: '900ms' }}
          />
          <span
            className='h-1.5 w-1.5 rounded-full bg-slate-500 animate-bounce'
            style={{ animationDelay: '300ms', animationDuration: '900ms' }}
          />
        </div>
      </div>
    </div>
  )
}
