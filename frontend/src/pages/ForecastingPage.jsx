import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { BarChart3, Play, Upload } from 'lucide-react'
import { useData } from '@/context/DataContext'
import { runForecast, getForecastModels } from '@/services/api'
import { ForecastChart } from '@/components/charts/FinancialCharts'
import Alert from '@/components/ui/Alert'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import toast from 'react-hot-toast'

export default function ForecastingPage() {
  const { hasData, sessionId } = useData()
  const [target, setTarget] = useState('revenue')
  const [model, setModel] = useState('linear_regression')
  const [periods, setPeriods] = useState(6)
  const [models, setModels] = useState({
    linear_regression: 'Linear Regression',
    random_forest: 'Random Forest',
  })
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    getForecastModels()
      .then((res) => {
        if (res.data?.models) setModels(res.data.models)
      })
      .catch(() => {})
  }, [])

  const executeForecast = async () => {
    if (!sessionId) return
    setLoading(true)
    setError(null)
    try {
      const res = await runForecast({
        session_id: sessionId,
        target,
        model,
        periods: Number(periods),
      })
      setResult(res.data)
    } catch (err) {
      setError(err.message)
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (sessionId && hasData) {
      executeForecast()
    }
  }, [sessionId])

  if (!hasData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-96 text-center">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4" style={{ background: 'var(--accent-muted)' }}>
          <BarChart3 size={28} style={{ color: 'var(--accent)' }} />
        </div>
        <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>Predictive Forecasting</h2>
        <p className="text-sm mb-6 max-w-md" style={{ color: 'var(--text-muted)' }}>
          Upload at least 6 months of financial history to train Scikit-learn forecasting models with chronological validation.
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
      <div className="card">
        <div className="grid md:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Target Metric
            </label>
            <select className="input" value={target} onChange={(e) => setTarget(e.target.value)}>
              <option value="revenue">Revenue</option>
              <option value="expenses">Expenses</option>
              <option value="profit">Net Profit</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>
              ML Model
            </label>
            <select className="input" value={model} onChange={(e) => setModel(e.target.value)}>
              {Object.entries(models).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Forecast Horizon: {periods} months
            </label>
            <input
              type="range"
              min="1"
              max="24"
              value={periods}
              onChange={(e) => setPeriods(e.target.value)}
              className="w-full accent-blue-500"
            />
          </div>

          <button onClick={executeForecast} className="btn btn-primary w-full" disabled={loading}>
            {loading ? <LoadingSpinner size="sm" /> : <Play size={16} />}
            Run Forecast
          </button>
        </div>
      </div>

      {error && <Alert type="warning" title="Forecasting unavailable" message={error} />}

      {result && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="card">
              <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Model</div>
              <div className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>{result.model}</div>
            </div>
            <div className="card">
              <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>MAE</div>
              <div className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                {result.metrics?.mae != null ? `$${result.metrics.mae.toLocaleString()}` : 'N/A'}
              </div>
            </div>
            <div className="card">
              <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>RMSE</div>
              <div className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                {result.metrics?.rmse != null ? `$${result.metrics.rmse.toLocaleString()}` : 'N/A'}
              </div>
            </div>
            <div className="card">
              <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>R² Score</div>
              <div className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                {result.metrics?.r2_score != null ? result.metrics.r2_score.toFixed(3) : 'N/A'}
              </div>
            </div>
            <div className="card">
              <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Train / Test Split</div>
              <div className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                {result.train_size} / {result.test_size} periods
              </div>
            </div>
          </div>

          <div className="card">
            <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
              {result.target.charAt(0).toUpperCase() + result.target.slice(1)} Historical Fit & {periods}-Month Projection
            </h3>
            <ForecastChart historical={result.historical} forecast={result.forecast} />
          </div>

          <div className="card">
            <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
              Projected Monthly Values
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
              {result.forecast?.map((item) => (
                <div
                  key={item.period}
                  className="p-3 rounded-xl border"
                  style={{ background: 'var(--bg-primary)', borderColor: 'var(--border)' }}
                >
                  <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>{item.period}</div>
                  <div className="text-sm font-bold text-purple-400">
                    ${Number(item.predicted).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Alert
            type="info"
            title="Model Methodology & Limitations"
            message={result.disclaimer}
          />
        </>
      )}
    </div>
  )
}
