import { useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'

import { getDomainConfig, setDomain } from '../../config/domains.js'

/**
 * Domain switcher toggle for General/Research modes.
 *
 * @param {{
 * currentDomain: 'general' | 'research',
 * onDomainChange: (domain: 'general' | 'research') => void,
 * }} props - Component props.
 * @returns {JSX.Element} Domain switcher UI.
 */
export default function DomainSwitcher({ currentDomain = 'general', onDomainChange }) {
  const [toastMessage, setToastMessage] = useState('')
  const [logoLoadError, setLogoLoadError] = useState(false)

  const domain = currentDomain === 'research' ? 'research' : 'general'
  const isResearch = domain === 'research'

  const activeColor = useMemo(() => getDomainConfig(domain).primaryColor, [domain])

  useEffect(() => {
    if (!toastMessage) return undefined

    const timer = window.setTimeout(() => {
      setToastMessage('')
    }, 1800)

    return () => window.clearTimeout(timer)
  }, [toastMessage])

  const handleToggle = (nextDomain) => {
    if (nextDomain === domain) return

    setDomain(nextDomain)
    onDomainChange(nextDomain)

    setToastMessage(nextDomain === 'research' ? 'Switched to Research Mode!' : 'Switched to General Mode!')
  }

  return (
    <div className='relative inline-flex flex-col items-end gap-2'>
      <div className='relative inline-flex h-9 w-[220px] items-center rounded-full border border-slate-200 bg-slate-100 p-1 sm:h-10 sm:w-[250px]'>
        <span
          className='absolute top-1 bottom-1 w-[calc(50%-0.25rem)] rounded-full shadow-sm transition-all duration-300 ease-out'
          style={{
            backgroundColor: activeColor,
            transform: isResearch ? 'translateX(calc(100% + 0.25rem))' : 'translateX(0)',
          }}
        />

        <button
          type='button'
          onClick={() => handleToggle('general')}
          className={`relative z-10 inline-flex h-full w-1/2 items-center justify-center rounded-full px-2 text-xs font-semibold transition-colors sm:text-sm ${
            !isResearch ? 'text-white' : 'text-slate-500 hover:text-slate-700'
          }`}
          aria-pressed={!isResearch}
        >
          <span className='inline-flex items-center gap-1'>
            {logoLoadError ? (
              <span aria-hidden='true'>🤖</span>
            ) : (
              <img
                src='/dark-energy-logo.png'
                alt='Dark Energy logo'
                className='h-4 w-4 rounded-full object-cover'
                onError={() => setLogoLoadError(true)}
              />
            )}
            <span>General</span>
          </span>
        </button>

        <button
          type='button'
          onClick={() => handleToggle('research')}
          className={`relative z-10 inline-flex h-full w-1/2 items-center justify-center rounded-full px-2 text-xs font-semibold transition-colors sm:text-sm ${
            isResearch ? 'text-white' : 'text-slate-500 hover:text-slate-700'
          }`}
          aria-pressed={isResearch}
        >
          🔬 Research
        </button>
      </div>

      {toastMessage && (
        <div className='animate-fadeIn rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 shadow-sm'>
          {toastMessage}
        </div>
      )}
    </div>
  )
}

DomainSwitcher.propTypes = {
  currentDomain: PropTypes.oneOf(['general', 'research']).isRequired,
  onDomainChange: PropTypes.func.isRequired,
}
