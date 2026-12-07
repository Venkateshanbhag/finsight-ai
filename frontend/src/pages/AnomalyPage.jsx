import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, ShieldAlert, Upload, RefreshCw } from 'lucide-react'
import { useData } from '@/context/DataContext'
import { detectAnomalies } from '@/services/api'
import Alert from '@/components/ui/Alert'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import toast from 'react-hot-toast'

const SEVERITY_BADGE = {
  critical: { bg: 'rgba(239,68,68,0.12)', text: '#EF4444', border: 'rgba(239,68,68,0.3)' },
  high: { bg: 'rgba(249,115,22,0.12)', text: '#F97316', border: 'rgba(249,115,22,0.3)' },
  medium: { bg: 'rgba(245,158,11,0.12)', text: '#F59E0B', border: 'rgba(245,158,11,0.3)' },
  low: { bg: 'rgba(59,130,246,0.12)', text: '#3B82F6', border: 'rgba(59,130,246,0.3)' },
}

export default function AnomalyPage() {
  const { hasData, sessionId } = useData()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [severityFilter, setSeverityFilter] = useState('all')
  const [reviewedIds, setReviewedIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('finsight-reviewed-anomalies') || '[]')
    } catch {
      return []
    }
  })

  const runDetection = async () => {
    if (!sessionId) return
    setLoading(true)
    try {
      const res = await detectAnomalies(sessionId)
      setData(res.data)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (sessionId && hasData) {
      runDetection()
    }
  }, [sessionId])

  const toggleReviewed = (key) => {
    setReviewedIds((prev) => {
      const next = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
      localStorage.setItem('finsight-reviewed-anomalies', JSON.stringify(next))
      return next
    })
  }

  const anomalies = data?.anomalies || []
  const filtered = useMemo(() => {
    if (severityFilter === 'all') return anomalies
    if (severityFilter === 'unreviewed') {
      return anomalies.filter((a, i) => !reviewedIds.includes(`${sessionId}-${a.type}-${a.date}-${i}`))
    }
    return anomalies.filter((a) => a.severity === severityFilter)
  }, [anomalies, severityFilter, reviewedIds, sessionId])

  if (!hasData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-96 text-center">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4" style={{ background: 'var(--accent-muted)' }}>
          <ShieldAlert size={28} style={{ color: 'var(--accent)' }} />
        </div>
        <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>Anomaly Detection</h2>
        <p className="text-sm mb-6 max-w-md" style={{ color: 'var(--text-muted)' }}>
          Upload financial data to run Z-score, Isolation Forest, duplicate, and trend-break anomaly detection.
        </p>
        <Link to="/upload" className="btn btn-primary">
          <Upload size={18} />
          Upload Data
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Alert
        type="info"
        title="Statistical & ML Pattern Flagging"
        message="Flagged records indicate statistical outliers, trend breaks, or potential duplicates — not confirmed fraud. Review each item against supporting invoices or receipts."
      />

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { label: 'Total Flagged', val: data?.total ?? 0, color: 'var(--text-primary)' },
          { label: 'Critical', val: data?.severity_counts?.critical ?? 0, color: '#EF4444' },
          { label: 'High', val: data?.severity_counts?.high ?? 0, color: '#F97316' },
          { label: 'Medium', val: data?.severity_counts?.medium ?? 0, color: '#F59E0B' },
          { label: 'Low', val: data?.severity_counts?.low ?? 0, color: '#3B82F6' },
        ].map((c) => (
          <div key={c.label} className="card">
            <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>{c.label}</div>
            <div className="text-2xl font-bold" style={{ color: c.color }}>{c.val}</div>
          </div>
        ))}
      </div>

      <div className="card flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {['all', 'unreviewed', 'critical', 'high', 'medium', 'low'].map((f) => (
            <button
              key={f}
              onClick={() => setSeverityFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all ${
                severityFilter === f ? 'bg-blue-500 text-white' : ''
              }`}
              style={
                severityFilter !== f
                  ? { background: 'var(--bg-primary)', color: 'var(--text-muted)', border: '1px solid var(--border)' }
                  : {}
              }
            >
              {f}
            </button>
          ))}
        </div>
        <button onClick={runDetection} className="btn btn-ghost text-xs py-1.5 px-3" disabled={loading}>
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Re-scan
        </button>
      </div>

      {loading ? (
        <div className="py-12">
          <LoadingSpinner size="lg" text="Scanning dataset for anomalies..." />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card text-center py-12">
          <CheckCircle2 size={32} className="text-emerald-500 mx-auto mb-3" />
          <h3 className="font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>No Matching Anomalies</h3>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            No anomalies match the current filter criteria.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item, idx) => {
            const key = `${sessionId}-${item.type}-${item.date}-${idx}`
            const isReviewed = reviewedIds.includes(key)
            const badge = SEVERITY_BADGE[item.severity] || SEVERITY_BADGE.medium

            return (
              <div
                key={key}
                className="card flex flex-col md:flex-row md:items-center justify-between gap-4"
                style={{ opacity: isReviewed ? 0.65 : 1 }}
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="text-[11px] font-semibold uppercase px-2.5 py-0.5 rounded-full border"
                      style={{ background: badge.bg, color: badge.text, borderColor: badge.border }}
                    >
                      {item.severity}
                    </span>
                    <span className="text-xs font-medium px-2 py-0.5 rounded-md" style={{ background: 'var(--bg-primary)', color: 'var(--text-secondary)' }}>
                      {item.method}
                    </span>
                    {item.date && (
                      <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{item.date}</span>
                    )}
                    {item.category && (
                      <span className="text-xs" style={{ color: 'var(--accent)' }}>{item.category}</span>
                    )}
                  </div>
                  <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {item.description}
                  </div>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {item.explanation}
                  </p>
                </div>

                <div className="flex items-center gap-4 flex-shrink-0">
                  {item.value !== undefined && item.value !== null && (
                    <div className="text-right">
                      <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Flagged Value</div>
                      <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                        ${Number(item.value).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </div>
                    </div>
                  )}
                  <button
                    onClick={() => toggleReviewed(key)}
                    className={`btn text-xs py-1.5 px-3 ${isReviewed ? 'btn-ghost' : 'btn-primary'}`}
                  >
                    <CheckCircle2 size={14} />
                    {isReviewed ? 'Reviewed' : 'Mark Reviewed'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
