import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { FileText, Download, FileSpreadsheet, Upload, RefreshCw } from 'lucide-react'
import { useData } from '@/context/DataContext'
import { getReportPreview, downloadPdfReport, downloadExcelReport } from '@/services/api'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import Alert from '@/components/ui/Alert'
import toast from 'react-hot-toast'

export default function ReportsPage() {
  const { hasData, sessionId } = useData()
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(false)
  const [downloading, setDownloading] = useState(null)

  const loadPreview = async () => {
    if (!sessionId) return
    setLoading(true)
    try {
      const res = await getReportPreview(sessionId)
      setReport(res.data)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (sessionId && hasData) {
      loadPreview()
    }
  }, [sessionId])

  const handleDownload = async (type) => {
    if (!sessionId) return
    setDownloading(type)
    try {
      const res = type === 'pdf'
        ? await downloadPdfReport(sessionId)
        : await downloadExcelReport(sessionId)

      const blob = new Blob([res.data], {
        type: type === 'pdf'
          ? 'application/pdf'
          : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `finsight_report.${type === 'pdf' ? 'pdf' : 'xlsx'}`
      a.click()
      URL.revokeObjectURL(url)
      toast.success(`${type.toUpperCase()} report downloaded`)
    } catch (err) {
      toast.error(`Download failed: ${err.message}`)
    } finally {
      setDownloading(null)
    }
  }

  if (!hasData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-96 text-center">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4" style={{ background: 'var(--accent-muted)' }}>
          <FileText size={28} style={{ color: 'var(--accent)' }} />
        </div>
        <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>Financial Reports</h2>
        <p className="text-sm mb-6 max-w-md" style={{ color: 'var(--text-muted)' }}>
          Upload your financial data to preview executive summaries and export polished PDF and Excel reports.
        </p>
        <Link to="/upload" className="btn btn-primary">
          <Upload size={18} />
          Upload Data
        </Link>
      </div>
    )
  }

  const kpis = report?.kpis || {}

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="card flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
            Executive Financial Report
          </h2>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {report?.filename ? `Dataset: ${report.filename}` : 'Generated from your active dataset'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={loadPreview} className="btn btn-ghost text-xs py-2 px-3" disabled={loading}>
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
          <button
            onClick={() => handleDownload('excel')}
            className="btn btn-ghost text-xs py-2 px-4"
            disabled={downloading === 'excel'}
          >
            <FileSpreadsheet size={15} className="text-emerald-500" />
            {downloading === 'excel' ? 'Exporting...' : 'Export Excel (.xlsx)'}
          </button>
          <button
            onClick={() => handleDownload('pdf')}
            className="btn btn-primary text-xs py-2 px-4"
            disabled={downloading === 'pdf'}
          >
            <Download size={15} />
            {downloading === 'pdf' ? 'Generating...' : 'Download PDF'}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-12">
          <LoadingSpinner size="lg" text="Generating executive report..." />
        </div>
      ) : report ? (
        <div className="space-y-6">
          <div className="card">
            <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--accent)' }}>
              1. Executive Summary
            </h3>
            <div className="text-sm whitespace-pre-wrap leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {report.executive_summary}
            </div>
          </div>

          <div className="card">
            <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--accent)' }}>
              2. Financial Performance Summary
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {[
                { label: 'Total Revenue', val: kpis.total_revenue != null ? `$${kpis.total_revenue.toLocaleString()}` : 'N/A' },
                { label: 'Total Expenses', val: kpis.total_expenses != null ? `$${kpis.total_expenses.toLocaleString()}` : 'N/A' },
                { label: 'Net Profit', val: kpis.net_profit != null ? `$${kpis.net_profit.toLocaleString()}` : 'N/A' },
                { label: 'Profit Margin', val: kpis.profit_margin != null ? `${kpis.profit_margin.toFixed(2)}%` : 'N/A' },
                { label: 'Expense Ratio', val: kpis.operating_expense_ratio != null ? `${kpis.operating_expense_ratio.toFixed(2)}%` : 'N/A' },
                { label: 'Records Analyzed', val: kpis.record_count?.toLocaleString() ?? 'N/A' },
              ].map((item) => (
                <div key={item.label} className="p-3 rounded-xl" style={{ background: 'var(--bg-primary)' }}>
                  <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>{item.label}</div>
                  <div className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>{item.val}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="card">
              <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--accent)' }}>
                3. Top Expense Categories
              </h3>
              {report.expense_categories?.length ? (
                <div className="space-y-2.5">
                  {report.expense_categories.slice(0, 6).map((cat) => (
                    <div key={cat.category} className="flex items-center justify-between text-xs">
                      <span style={{ color: 'var(--text-secondary)' }}>{cat.category}</span>
                      <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                        ${Number(cat.value).toLocaleString()} ({cat.percentage?.toFixed(1)}%)
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>No expense category column detected.</p>
              )}
            </div>

            <div className="card">
              <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--accent)' }}>
                4. Anomaly Detection Summary
              </h3>
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span style={{ color: 'var(--text-secondary)' }}>Total Flagged Items</span>
                  <span className="font-bold" style={{ color: 'var(--text-primary)' }}>{report.anomalies_count}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--text-secondary)' }}>Critical Severity</span>
                  <span className="font-bold text-red-500">{report.anomalies_by_severity?.critical ?? 0}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--text-secondary)' }}>High Severity</span>
                  <span className="font-bold text-orange-400">{report.anomalies_by_severity?.high ?? 0}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--text-secondary)' }}>Medium Severity</span>
                  <span className="font-bold text-yellow-500">{report.anomalies_by_severity?.medium ?? 0}</span>
                </div>
              </div>
            </div>
          </div>

          <Alert
            type="info"
            title="Report Methodology & Limitations"
            message="All figures in this report are computed directly from your uploaded dataset. PDF and Excel exports preserve these verified numbers."
          />
        </div>
      ) : null}
    </div>
  )
}
