import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Download, Filter, TrendingUp, Layers, Upload } from 'lucide-react'
import { useData } from '@/context/DataContext'
import { RevenueExpensesChart, ProfitBarChart, CategoryPieChart } from '@/components/charts/FinancialCharts'

export default function AnalysisPage() {
  const { hasData, chartData, datasetInfo } = useData()
  const [granularity, setGranularity] = useState('monthly')
  const [startPeriod, setStartPeriod] = useState('')
  const [endPeriod, setEndPeriod] = useState('')

  const rawTrends = chartData?.revenue_trend || []

  const filteredTrends = useMemo(() => {
    let items = rawTrends
    if (startPeriod) items = items.filter((d) => d.period >= startPeriod)
    if (endPeriod) items = items.filter((d) => d.period <= endPeriod)

    if (granularity === 'monthly') return items

    const grouped = {}
    items.forEach((d) => {
      const [year, month] = d.period.split('-')
      let key = year
      if (granularity === 'quarterly' && month) {
        const q = Math.ceil(parseInt(month, 10) / 3)
        key = `${year}-Q${q}`
      }
      if (!grouped[key]) {
        grouped[key] = { period: key, revenue: 0, expenses: 0, profit: 0 }
      }
      grouped[key].revenue += d.revenue || 0
      grouped[key].expenses += d.expenses || 0
      grouped[key].profit += d.profit || 0
    })

    return Object.values(grouped).map((g) => ({
      ...g,
      revenue: Math.round(g.revenue * 100) / 100,
      expenses: Math.round(g.expenses * 100) / 100,
      profit: Math.round(g.profit * 100) / 100,
    }))
  }, [rawTrends, granularity, startPeriod, endPeriod])

  const exportCsv = () => {
    if (!filteredTrends.length) return
    const headers = ['Period', 'Revenue', 'Expenses', 'Profit']
    const rows = filteredTrends.map((r) => [r.period, r.revenue, r.expenses, r.profit].join(','))
    const csv = [headers.join(','), ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `finsight_${granularity}_analysis.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (!hasData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-96 text-center">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4" style={{ background: 'var(--accent-muted)' }}>
          <TrendingUp size={28} style={{ color: 'var(--accent)' }} />
        </div>
        <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>No Financial Data Loaded</h2>
        <p className="text-sm mb-6 max-w-md" style={{ color: 'var(--text-muted)' }}>
          Upload a dataset or load the demo dataset to explore period comparisons, breakdowns, and top transactions.
        </p>
        <Link to="/upload" className="btn btn-primary">
          <Upload size={18} />
          Upload Data
        </Link>
      </div>
    )
  }

  const periods = rawTrends.map((d) => d.period)

  return (
    <div className="space-y-6">
      <div className="card flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
            <Filter size={16} />
            <span>Granularity:</span>
          </div>
          <div className="flex rounded-xl p-1" style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)' }}>
            {['monthly', 'quarterly', 'yearly'].map((g) => (
              <button
                key={g}
                onClick={() => setGranularity(g)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all ${
                  granularity === g ? 'bg-blue-500 text-white' : ''
                }`}
                style={granularity !== g ? { color: 'var(--text-muted)' } : {}}
              >
                {g}
              </button>
            ))}
          </div>

          {periods.length > 0 && (
            <div className="flex items-center gap-2 text-xs">
              <select
                className="input py-1.5 px-2.5 text-xs w-auto"
                value={startPeriod}
                onChange={(e) => setStartPeriod(e.target.value)}
                aria-label="Start period"
              >
                <option value="">From: Earliest</option>
                {periods.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <span style={{ color: 'var(--text-muted)' }}>to</span>
              <select
                className="input py-1.5 px-2.5 text-xs w-auto"
                value={endPeriod}
                onChange={(e) => setEndPeriod(e.target.value)}
                aria-label="End period"
              >
                <option value="">To: Latest</option>
                {periods.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        <button onClick={exportCsv} className="btn btn-ghost text-xs py-2 px-3" disabled={!filteredTrends.length}>
          <Download size={14} />
          Export CSV
        </button>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
            Revenue vs Expenses ({granularity})
          </h3>
          <RevenueExpensesChart data={filteredTrends} />
        </div>
        <div className="card">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
            Profitability Trend ({granularity})
          </h3>
          <ProfitBarChart data={filteredTrends} />
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
            Revenue Distribution by Category
          </h3>
          <CategoryPieChart data={chartData?.revenue_categories || []} label="Revenue" />
        </div>
        <div className="card">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
            Expense Breakdown by Category
          </h3>
          <CategoryPieChart data={chartData?.expense_categories || []} label="Expenses" />
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <Layers size={16} className="text-blue-400" />
            <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Top Revenue Records</h3>
          </div>
          {chartData?.top_revenue?.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b" style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
                    <th className="text-left py-2 pr-3">Date</th>
                    <th className="text-left py-2 pr-3">Category</th>
                    <th className="text-right py-2">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {chartData.top_revenue.map((row, idx) => (
                    <tr key={idx} className="border-b last:border-0" style={{ borderColor: 'var(--border)' }}>
                      <td className="py-2.5 pr-3" style={{ color: 'var(--text-secondary)' }}>
                        {row[datasetInfo?.column_mapping?.date] ? String(row[datasetInfo.column_mapping.date]).slice(0, 10) : '—'}
                      </td>
                      <td className="py-2.5 pr-3" style={{ color: 'var(--text-primary)' }}>
                        {row[datasetInfo?.column_mapping?.category] || row.Description || 'General'}
                      </td>
                      <td className="py-2.5 text-right font-semibold text-emerald-500">
                        ${Number(row[datasetInfo?.column_mapping?.revenue] || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>No top revenue records available.</p>
          )}
        </div>

        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <Layers size={16} className="text-red-400" />
            <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Top Expense Records</h3>
          </div>
          {chartData?.top_expenses?.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b" style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
                    <th className="text-left py-2 pr-3">Date</th>
                    <th className="text-left py-2 pr-3">Category</th>
                    <th className="text-right py-2">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {chartData.top_expenses.map((row, idx) => (
                    <tr key={idx} className="border-b last:border-0" style={{ borderColor: 'var(--border)' }}>
                      <td className="py-2.5 pr-3" style={{ color: 'var(--text-secondary)' }}>
                        {row[datasetInfo?.column_mapping?.date] ? String(row[datasetInfo.column_mapping.date]).slice(0, 10) : '—'}
                      </td>
                      <td className="py-2.5 pr-3" style={{ color: 'var(--text-primary)' }}>
                        {row[datasetInfo?.column_mapping?.category] || row.Description || 'General'}
                      </td>
                      <td className="py-2.5 text-right font-semibold text-red-400">
                        ${Number(row[datasetInfo?.column_mapping?.expenses] || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>No top expense records available.</p>
          )}
        </div>
      </div>

      <div className="card">
        <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
          Period Breakdown Table
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b" style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
                <th className="text-left py-2.5 px-3">Period</th>
                <th className="text-right py-2.5 px-3">Revenue</th>
                <th className="text-right py-2.5 px-3">Expenses</th>
                <th className="text-right py-2.5 px-3">Net Profit</th>
                <th className="text-right py-2.5 px-3">Margin</th>
              </tr>
            </thead>
            <tbody>
              {filteredTrends.map((row) => {
                const margin = row.revenue > 0 ? ((row.profit / row.revenue) * 100).toFixed(1) : '0.0'
                return (
                  <tr key={row.period} className="border-b last:border-0" style={{ borderColor: 'var(--border)' }}>
                    <td className="py-2.5 px-3 font-medium" style={{ color: 'var(--text-primary)' }}>{row.period}</td>
                    <td className="py-2.5 px-3 text-right text-blue-400">${row.revenue.toLocaleString()}</td>
                    <td className="py-2.5 px-3 text-right text-red-400">${row.expenses.toLocaleString()}</td>
                    <td className={`py-2.5 px-3 text-right font-semibold ${row.profit >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                      ${row.profit.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-right" style={{ color: 'var(--text-secondary)' }}>{margin}%</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
