import { useState, useEffect } from 'react'
import { Moon, Sun, Trash2, Save, Database, CheckCircle } from 'lucide-react'
import { useTheme } from '@/context/ThemeContext'
import { useData } from '@/context/DataContext'
import { updateColumnMapping, clearSession, checkHealth } from '@/services/api'
import toast from 'react-hot-toast'

const ROLES = ['date', 'revenue', 'expenses', 'profit', 'category']

export default function SettingsPage() {
  const { theme, toggleTheme } = useTheme()
  const { hasData, sessionId, datasetInfo, columnMapping, refreshData, clearData } = useData()
  const [mapping, setMapping] = useState(columnMapping || {})
  const [saving, setSaving] = useState(false)
  const [apiHealth, setApiHealth] = useState(null)

  useEffect(() => {
    setMapping(columnMapping || {})
  }, [columnMapping])

  useEffect(() => {
    checkHealth()
      .then((res) => setApiHealth(res.data))
      .catch(() => setApiHealth({ status: 'unreachable' }))
  }, [])

  const handleSaveMapping = async () => {
    if (!sessionId) return
    setSaving(true)
    try {
      await updateColumnMapping(sessionId, mapping)
      await refreshData()
      toast.success('Column mapping updated and KPIs recalculated')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleClearSession = async () => {
    if (sessionId) {
      try {
        await clearSession(sessionId)
      } catch {
        // ignore if already cleared
      }
    }
    clearData()
    toast.success('Session cleared')
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="card flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Appearance</h3>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Switch between dark navy and clean light mode
          </p>
        </div>
        <button onClick={toggleTheme} className="btn btn-ghost text-xs py-2 px-4">
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          {theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        </button>
      </div>

      {hasData && (
        <div className="card space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Manual Column Mapping</h3>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Override automatic column detection if your spreadsheet uses custom headers
              </p>
            </div>
            <button onClick={handleSaveMapping} className="btn btn-primary text-xs py-2 px-4" disabled={saving}>
              <Save size={14} />
              {saving ? 'Saving...' : 'Save Mapping'}
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {ROLES.map((role) => (
              <div key={role}>
                <label className="block text-xs font-medium capitalize mb-1" style={{ color: 'var(--text-secondary)' }}>
                  {role} Column
                </label>
                <select
                  className="input text-xs"
                  value={mapping[role] || ''}
                  onChange={(e) => setMapping((prev) => ({ ...prev, [role]: e.target.value || null }))}
                >
                  <option value="">Not mapped</option>
                  {role === 'profit' && <option value="__computed__">Computed (Revenue - Expenses)</option>}
                  {(datasetInfo?.columns || []).map((col) => (
                    <option key={col} value={col}>{col}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'var(--accent-muted)' }}>
            <Database size={18} style={{ color: 'var(--accent)' }} />
          </div>
          <div>
            <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Active Session</h3>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {hasData ? `${datasetInfo?.filename} (${datasetInfo?.row_count} rows)` : 'No active dataset loaded'}
            </p>
          </div>
        </div>
        {hasData && (
          <button onClick={handleClearSession} className="btn btn-ghost text-xs py-2 px-4 text-red-400">
            <Trash2 size={14} />
            Clear Dataset
          </button>
        )}
      </div>

      <div className="card flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Backend API Status</h3>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            FastAPI server connectivity
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium">
          <CheckCircle size={15} className={apiHealth?.status === 'healthy' ? 'text-emerald-500' : 'text-red-500'} />
          <span style={{ color: 'var(--text-secondary)' }}>
            {apiHealth?.status === 'healthy' ? 'Connected (Healthy)' : apiHealth?.status || 'Checking...'}
          </span>
        </div>
      </div>
    </div>
  )
}
