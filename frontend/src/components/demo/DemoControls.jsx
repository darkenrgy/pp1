import { useEffect, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'

import { clearDemoData, loadDemoData } from '../../config/demoData.js'
import api from '../../services/api.js'
import { getGoogleCalendarUrl } from '../../utils/calendar.js'

/**
 * Demo controls panel for live presentations and QA flows.
 *
 * Features:
 * - Dev-only visibility
 * - Floating launcher button
 * - Load/Clear demo data
 * - Quick domain toggle
 * - Optional auto-play prompt runner
 * - Keyboard shortcuts
 *
 * Shortcuts:
 * - Ctrl+Shift+D: Toggle panel
 * - Ctrl+Shift+L: Load demo data
 * - Ctrl+Shift+C: Clear demo data
 *
 * @param {{
 * currentDomain: 'general' | 'research',
 * onDomainChange?: (domain: 'general' | 'research') => void,
 * onRefreshData?: () => void | Promise<void>,
 * examplePrompts?: string[],
 * onAutoPrompt?: (prompt: string) => (void | Promise<{entities?: object}>),
 * }} props - Component props.
 * @returns {JSX.Element | null} Demo controls component.
 */
export default function DemoControls({
  currentDomain = 'general',
  onDomainChange = () => {},
  onRefreshData = () => {},
  examplePrompts = [],
  onAutoPrompt,
}) {
  const [open, setOpen] = useState(false)
  const [logoLoadError, setLogoLoadError] = useState(false)
  const [busyAction, setBusyAction] = useState('')
  const [toast, setToast] = useState(null)
  const [autoPlayRunning, setAutoPlayRunning] = useState(false)
  const [autoPlayLogs, setAutoPlayLogs] = useState([])
  const autoPlayCancelRef = useRef(false)

  const isDevMode = useMemo(() => {
    const processDev =
      typeof process !== 'undefined' && process?.env?.NODE_ENV === 'development'
    const viteDev = typeof import.meta !== 'undefined' && import.meta?.env?.DEV
    const queryEnabled =
      typeof window !== 'undefined' && window.location.search.includes('demo=true')
    const localhost = typeof window !== 'undefined' && window.location.hostname === 'localhost'

    return processDev || viteDev || queryEnabled || localhost
  }, [])

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(null), 2200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const runRefresh = async () => {
    await Promise.resolve(onRefreshData?.())
  }

  const handleLoadDemo = async () => {
    if (busyAction || autoPlayRunning) return

    setBusyAction('load')
    try {
      const result = await loadDemoData(currentDomain)
      await runRefresh()
      setToast({
        type: result.success ? 'success' : 'error',
        message: result.success
          ? `Loaded ${result.imported} demo tasks for ${currentDomain} mode.`
          : `Loaded ${result.imported} tasks with ${result.failed} failures.`,
      })
    } catch (error) {
      setToast({
        type: 'error',
        message: error?.message || 'Failed to load demo data.',
      })
    } finally {
      setBusyAction('')
    }
  }

  const handleClearDemo = async () => {
    if (busyAction || autoPlayRunning) return

    const confirmed = window.confirm(
      'Clear demo data now? This removes all demo-tagged tasks from the current list.'
    )
    if (!confirmed) return

    setBusyAction('clear')
    try {
      const result = await clearDemoData()
      await runRefresh()
      setToast({
        type: result.success ? 'success' : 'error',
        message: result.success
          ? `Cleared ${result.deleted} demo tasks.`
          : `Cleared ${result.deleted} tasks with ${result.failed} failures.`,
      })
    } catch (error) {
      setToast({
        type: 'error',
        message: error?.message || 'Failed to clear demo data.',
      })
    } finally {
      setBusyAction('')
    }
  }

  const handleToggleDomain = () => {
    if (busyAction || autoPlayRunning) return
    const nextDomain = currentDomain === 'research' ? 'general' : 'research'
    onDomainChange(nextDomain)
    setToast({
      type: 'success',
      message: `Switched to ${nextDomain === 'research' ? 'Research' : 'General'} mode.`,
    })
  }

  const handleSyncUpcomingToGoogle = async () => {
    if (busyAction || autoPlayRunning) return

    setBusyAction('sync-calendar')
    try {
      const allTasks = await api.get('/tasks')
      const now = Date.now()

      const upcoming = (Array.isArray(allTasks) ? allTasks : [])
        .filter((task) => task?.status !== 'completed' && task?.datetime)
        .map((task) => ({ ...task, __time: new Date(task.datetime).getTime() }))
        .filter((task) => Number.isFinite(task.__time) && task.__time >= now)
        .sort((a, b) => a.__time - b.__time)
        .slice(0, 10)

      if (upcoming.length === 0) {
        setToast({ type: 'error', message: 'No upcoming scheduled tasks found.' })
        return
      }

      let opened = 0
      for (const task of upcoming) {
        const url = getGoogleCalendarUrl(task)
        if (!url) continue
        const popup = window.open(url, '_blank', 'noopener,noreferrer')
        if (popup) opened += 1
      }

      if (opened === 0) {
        setToast({
          type: 'error',
          message: 'Pop-up blocked. Allow pop-ups to open Google Calendar event pages.',
        })
        return
      }

      setToast({
        type: 'success',
        message: `Opened ${opened} Google Calendar event page(s).`,
      })
    } catch (error) {
      setToast({
        type: 'error',
        message: error?.message || 'Failed to sync upcoming tasks to Google Calendar.',
      })
    } finally {
      setBusyAction('')
    }
  }

  const stopAutoPlay = () => {
    autoPlayCancelRef.current = true
    setAutoPlayRunning(false)
    setToast({ type: 'success', message: 'Auto-play stopped.' })
  }

  const handleAutoPlay = async () => {
    if (!onAutoPrompt || autoPlayRunning || busyAction) return

    const prompts = (Array.isArray(examplePrompts) ? examplePrompts : []).slice(0, 6)
    if (prompts.length === 0) {
      setToast({ type: 'error', message: 'No example prompts available for auto-play.' })
      return
    }

    autoPlayCancelRef.current = false
    setAutoPlayRunning(true)
    setAutoPlayLogs([])

    try {
      for (let index = 0; index < prompts.length; index += 1) {
        if (autoPlayCancelRef.current) break

        const prompt = prompts[index]
        let entities = null
        try {
          const result = await Promise.resolve(onAutoPrompt(prompt))
          entities = result?.entities || null
        } catch {
          entities = null
        }

        setAutoPlayLogs((prev) => [
          ...prev,
          {
            prompt,
            entities,
          },
        ])

        if (index < prompts.length - 1 && !autoPlayCancelRef.current) {
          await new Promise((resolve) => window.setTimeout(resolve, 5000))
        }
      }

      if (!autoPlayCancelRef.current) {
        setToast({ type: 'success', message: 'Auto-play demo completed.' })
      }
    } finally {
      setAutoPlayRunning(false)
    }
  }

  useEffect(() => {
    if (!isDevMode) return undefined

    const onKeyDown = (event) => {
      if (!(event.ctrlKey && event.shiftKey)) return

      const key = event.key.toLowerCase()
      if (key === 'd') {
        event.preventDefault()
        setOpen((prev) => !prev)
        return
      }

      if (key === 'l') {
        event.preventDefault()
        handleLoadDemo()
        return
      }

      if (key === 'c') {
        event.preventDefault()
        handleClearDemo()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isDevMode, handleLoadDemo, handleClearDemo])

  if (!isDevMode) {
    return null
  }

  return (
    <div className='fixed bottom-4 right-4 z-[120] flex flex-col items-end gap-2'>
      {toast && (
        <div
          className={`animate-fadeIn rounded-lg border px-3 py-2 text-xs font-medium shadow-md ${
            toast.type === 'success'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
              : 'border-red-300 bg-red-50 text-red-800'
          }`}
        >
          {toast.message}
        </div>
      )}

      {open && (
        <div className='w-[310px] max-w-[92vw] rounded-2xl border border-white/40 bg-white/50 p-3 shadow-xl backdrop-blur-md transition-all duration-300 dark:border-slate-600/40 dark:bg-slate-900/50'>
          <div className='mb-3 flex items-center justify-between'>
            <h3 className='text-sm font-semibold text-slate-800 dark:text-slate-100'>Demo Controls</h3>
            <button
              type='button'
              onClick={() => setOpen(false)}
              className='rounded-md px-2 py-1 text-xs text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            >
              Close
            </button>
          </div>

          <div className='space-y-2'>
            <button
              type='button'
              onClick={handleLoadDemo}
              disabled={Boolean(busyAction) || autoPlayRunning}
              className='w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-left text-sm font-medium text-slate-700 transition hover:-translate-y-0.5 hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100'
            >
              {busyAction === 'load' ? '⏳ Loading Demo Data...' : '📥 Load Demo Data'}
            </button>

            <button
              type='button'
              onClick={handleClearDemo}
              disabled={Boolean(busyAction) || autoPlayRunning}
              className='w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-left text-sm font-medium text-slate-700 transition hover:-translate-y-0.5 hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100'
            >
              {busyAction === 'clear' ? '⏳ Clearing Demo Data...' : '🧹 Clear Demo Data'}
            </button>

            <button
              type='button'
              onClick={handleToggleDomain}
              disabled={Boolean(busyAction) || autoPlayRunning}
              className='w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-left text-sm font-medium text-slate-700 transition hover:-translate-y-0.5 hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100'
            >
              🔄 Toggle Domain ({currentDomain === 'research' ? 'Research' : 'General'})
            </button>

            <button
              type='button'
              onClick={handleSyncUpcomingToGoogle}
              disabled={Boolean(busyAction) || autoPlayRunning}
              className='w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-left text-sm font-medium text-slate-700 transition hover:-translate-y-0.5 hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100'
            >
              {busyAction === 'sync-calendar'
                ? '⏳ Syncing Upcoming Tasks...'
                : '📅 Sync Upcoming to Google'}
            </button>

            {onAutoPrompt && (
              <button
                type='button'
                onClick={autoPlayRunning ? stopAutoPlay : handleAutoPlay}
                disabled={Boolean(busyAction)}
                className='w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-left text-sm font-medium text-slate-700 transition hover:-translate-y-0.5 hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100'
              >
                {autoPlayRunning ? '⏹ Stop Auto-play' : '▶️ Auto-play Demo'}
              </button>
            )}
          </div>

          <div className='mt-3 rounded-lg border border-slate-200 bg-white/70 p-2 text-[11px] text-slate-600 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-300'>
            <div className='font-semibold'>Shortcuts</div>
            <div>Ctrl+Shift+D: Toggle panel</div>
            <div>Ctrl+Shift+L: Load demo data</div>
            <div>Ctrl+Shift+C: Clear demo data</div>
          </div>

          {autoPlayLogs.length > 0 && (
            <div className='mt-3 max-h-40 space-y-2 overflow-y-auto rounded-lg border border-slate-200 bg-white/70 p-2 text-[11px] dark:border-slate-700 dark:bg-slate-900/40'>
              {autoPlayLogs.map((item, index) => (
                <div key={`${item.prompt}-${index}`} className='rounded border border-slate-200 bg-slate-50 p-2 dark:border-slate-700 dark:bg-slate-800'>
                  <div className='font-medium text-slate-700 dark:text-slate-100'>{item.prompt}</div>
                  <div className='mt-1 text-slate-500 dark:text-slate-300'>
                    Entities: {item.entities ? JSON.stringify(item.entities) : 'N/A'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <button
        type='button'
        onClick={() => setOpen((prev) => !prev)}
        className='rounded-full border border-white/40 bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl dark:bg-slate-100 dark:text-slate-900'
        aria-label='Toggle demo controls'
      >
        <span className='inline-flex items-center gap-2'>
          {logoLoadError ? (
            <span aria-hidden='true'>🎬</span>
          ) : (
            <img
              src='/dark-energy-logo.png'
              alt='Dark Energy logo'
              className='h-5 w-5 rounded-full object-cover'
              onError={() => setLogoLoadError(true)}
            />
          )}
          <span>Demo</span>
        </span>
      </button>
    </div>
  )
}

DemoControls.propTypes = {
  currentDomain: PropTypes.oneOf(['general', 'research']).isRequired,
  onDomainChange: PropTypes.func,
  onRefreshData: PropTypes.func,
  examplePrompts: PropTypes.arrayOf(PropTypes.string),
  onAutoPrompt: PropTypes.func,
}
