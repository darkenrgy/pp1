import PropTypes from 'prop-types'

/**
 * Clamp number into a min/max range.
 *
 * @param {number} value - Input value.
 * @param {number} min - Lower bound.
 * @param {number} max - Upper bound.
 * @returns {number} Clamped value.
 */
function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

/**
 * Render a compact bar visualization for key/value distributions.
 *
 * @param {{distribution: Record<string, number>}} props - Visualization props.
 * @returns {JSX.Element|null} Mini chart.
 */
function MiniDistribution({ distribution }) {
  if (!distribution || typeof distribution !== 'object') return null

  const entries = Object.entries(distribution)
  if (entries.length === 0) return null

  const maxValue = Math.max(...entries.map(([, value]) => Number(value) || 0), 1)

  return (
    <div className='mt-3 space-y-2'>
      {entries.slice(0, 5).map(([label, value]) => {
        const numericValue = Number(value) || 0
        const width = clamp((numericValue / maxValue) * 100, 0, 100)

        return (
          <div key={label} className='space-y-1'>
            <div className='flex items-center justify-between text-[11px] text-slate-600'>
              <span className='truncate'>{label}</span>
              <span>{numericValue}</span>
            </div>
            <div className='h-1.5 rounded-full bg-slate-100'>
              <div
                className='h-full rounded-full bg-primary-500 transition-all duration-300'
                style={{ width: `${width}%` }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}

MiniDistribution.propTypes = {
  distribution: PropTypes.object,
}

/**
 * Card component for rendering a single AI insight.
 *
 * @param {{insight: {type: string, icon: string, message: string, data?: object}}} props - Component props.
 * @returns {JSX.Element} Insight card.
 */
export default function InsightCard({ insight }) {
  const rateRaw = insight?.data?.rate ?? insight?.data?.completion_rate
  const rate = clamp(Number(rateRaw) || 0, 0, 100)

  let progressGradient = 'from-accent-500 to-primary-500'
  if (rate >= 80) progressGradient = 'from-accent-500 to-accent-600'
  else if (rate >= 60) progressGradient = 'from-primary-500 to-secondary-500'
  else progressGradient = 'from-danger-400 to-danger-500'

  return (
    <article className='animate-fadeIn rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md'>
      <div className='flex items-start gap-3'>
        <div className='text-3xl leading-none' aria-hidden='true'>
          {insight.icon || '💡'}
        </div>

        <div className='min-w-0 flex-1'>
          <p className='text-sm leading-relaxed text-slate-800'>{insight.message}</p>

          {insight.type === 'completion_rate' && (
            <div className='mt-3'>
              <div className='mb-1 flex items-center justify-between text-xs text-slate-600'>
                <span>Completion rate</span>
                <span>{rate.toFixed(1)}%</span>
              </div>
              <div className='h-2.5 overflow-hidden rounded-full bg-slate-100'>
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${progressGradient} transition-all duration-500`}
                  style={{ width: `${rate}%` }}
                />
              </div>
            </div>
          )}

          {insight?.data?.distribution && (
            <MiniDistribution distribution={insight.data.distribution} />
          )}
        </div>
      </div>
    </article>
  )
}

InsightCard.propTypes = {
  insight: PropTypes.shape({
    type: PropTypes.string.isRequired,
    icon: PropTypes.string,
    message: PropTypes.string.isRequired,
    data: PropTypes.object,
  }).isRequired,
}
