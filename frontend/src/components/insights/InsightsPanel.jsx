import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'

import InsightCard from './InsightCard.jsx'

/**
 * Panel that renders all AI-generated insights.
 *
 * @param {{insights: Array<object>, onRefresh?: () => Promise<void> | void}} props - Component props.
 * @returns {JSX.Element} Insights panel.
 */
export default function InsightsPanel({ insights, onRefresh }) {
  const [visibleCount, setVisibleCount] = useState(0)
  const [isRefreshing, setIsRefreshing] = useState(false)

  useEffect(() => {
    setVisibleCount(0)

    if (!Array.isArray(insights) || insights.length === 0) {
      return undefined
    }

    let index = 0
    const timer = setInterval(() => {
      index += 1
      setVisibleCount(index)
      if (index >= insights.length) {
        clearInterval(timer)
      }
    }, 80)

    return () => clearInterval(timer)
  }, [insights])

  const handleRefresh = async () => {
    if (!onRefresh || isRefreshing) return

    setIsRefreshing(true)
    try {
      await Promise.resolve(onRefresh())
    } finally {
      setIsRefreshing(false)
    }
  }

  const safeInsights = Array.isArray(insights) ? insights : []

  return (
    <section className='flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-sm'>
      <header className='sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur'>
        <h2 className='text-sm font-semibold text-slate-800'>💡 AI Insights</h2>

        {onRefresh ? (
          <button
            type='button'
            onClick={handleRefresh}
            disabled={isRefreshing}
            className='rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-all hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60'
          >
            {isRefreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        ) : null}
      </header>

      <div className='flex-1 space-y-3 overflow-y-auto p-3 scroll-smooth sm:p-4'>
        {safeInsights.length === 0 ? (
          <div className='rounded-xl border border-dashed border-slate-300 bg-white p-5 text-center text-sm text-slate-600'>
            Complete more tasks to unlock insights!
          </div>
        ) : (
          safeInsights.map((insight, index) => (
            <div
              key={`${insight.type}-${index}`}
              className={index < visibleCount ? 'animate-slideUp' : 'opacity-0'}
              style={{ animationDelay: `${index * 60}ms` }}
            >
              <InsightCard insight={insight} />
            </div>
          ))
        )}
      </div>
    </section>
  )
}

InsightsPanel.propTypes = {
  insights: PropTypes.arrayOf(
    PropTypes.shape({
      type: PropTypes.string,
      icon: PropTypes.string,
      message: PropTypes.string,
      data: PropTypes.object,
    })
  ).isRequired,
  onRefresh: PropTypes.func,
}
