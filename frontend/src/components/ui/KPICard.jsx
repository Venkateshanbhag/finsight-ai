import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

function formatValue(value, type) {
  if (value === null || value === undefined) return 'N/A'
  if (type === 'currency') return `$${Number(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  if (type === 'percent') return `${Number(value).toFixed(2)}%`
  if (type === 'number') return Number(value).toLocaleString()
  return String(value)
}

export default function KPICard({ title, value, type = 'currency', change, changeLabel, variant = 'revenue', icon: Icon }) {
  const isPositive = change > 0
  const isNegative = change < 0
  const isNeutral = change === 0 || change == null

  // For expenses, positive change is bad
  const isExpenseCard = variant === 'expenses' || variant === 'operating'
  const isGood = isExpenseCard ? isNegative : isPositive
  const isBad = isExpenseCard ? isPositive : isNegative

  return (
    <div className={`kpi-card ${variant}`}>
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            {title}
          </p>
        </div>
        {Icon && (
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: 'var(--accent-muted)' }}
          >
            <Icon size={18} style={{ color: 'var(--accent)' }} />
          </div>
        )}
      </div>

      {/* Value */}
      <div className="mb-3">
        <span
          className="text-xl font-bold tabular-nums block truncate"
          style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}
          title={value !== null && value !== undefined ? formatValue(value, type) : undefined}
        >
          {value === null || value === undefined ? (
            <span className="text-lg" style={{ color: 'var(--text-muted)' }}>No data</span>
          ) : formatValue(value, type)}
        </span>
      </div>

      {/* Change indicator */}
      {change !== null && change !== undefined && (
        <div className="flex items-center gap-1.5">
          {isNeutral ? (
            <Minus size={14} style={{ color: 'var(--text-muted)' }} />
          ) : isGood ? (
            <TrendingUp size={14} className="text-emerald-500" />
          ) : (
            <TrendingDown size={14} className="text-red-500" />
          )}
          <span
            className={`text-xs font-semibold ${
              isNeutral ? '' : isGood ? 'text-emerald-500' : 'text-red-500'
            }`}
            style={isNeutral ? { color: 'var(--text-muted)' } : {}}
          >
            {isNeutral ? '0.00%' : `${isPositive ? '+' : ''}${Number(change).toFixed(2)}%`}
          </span>
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {changeLabel || 'vs previous period'}
          </span>
        </div>
      )}

      {change === null && (
        <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
          {value !== null && value !== undefined ? 'Dataset summary metric' : 'Upload data to see trends'}
        </div>
      )}
    </div>
  )
}
