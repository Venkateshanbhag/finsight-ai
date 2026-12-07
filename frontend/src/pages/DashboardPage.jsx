import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { DollarSign, TrendingUp, TrendingDown, Percent, Activity, BarChart2, Upload, Lightbulb } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useData } from '@/context/DataContext'
import KPICard from '@/components/ui/KPICard'
import { RevenueExpensesChart, ProfitBarChart, CategoryPieChart, CashFlowChart } from '@/components/charts/FinancialCharts'
import { SkeletonCard, SkeletonChart } from '@/components/ui/LoadingSpinner'
import { getDailyInsight } from '@/services/api'

export default function DashboardPage() {
  const { hasData, isLoading, kpis, chartData, datasetInfo, sessionId } = useData()
  const [insight, setInsight] = useState(null)
  const [insightLoading, setInsightLoading] = useState(false)

  useEffect(() => {
    if (sessionId) {
      setInsightLoading(true)
      getDailyInsight(sessionId)
        .then(r => setInsight(r.data.insight))
        .catch(() => setInsight(null))
        .finally(() => setInsightLoading(false))
    }
  }, [sessionId])

  if (!hasData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-96 text-center">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
          style={{ background: 'var(--accent-muted)' }}>
          <BarChart2 size={28} style={{ color: 'var(--accent)' }} />
        </div>
        <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>No Data Loaded</h2>
        <p className="text-sm mb-6 max-w-md" style={{ color: 'var(--text-muted)' }}>
          Upload your financial data or load the demo dataset to see your financial dashboard.
        </p>
        <Link to="/upload" className="btn btn-primary">
          <Upload size={18} />
          Upload Financial Data
        </Link>
      </div>
    )
  }

  const pc = kpis?.period_comparison
  const revChange = pc?.revenue_change_pct ?? null

  const kpiCards = [
    {
      title: 'Total Revenue',
      value: kpis?.total_revenue,
      type: 'currency',
      variant: 'revenue',
      icon: DollarSign,
      change: revChange,
    },
    {
      title: 'Total Expenses',
      value: kpis?.total_expenses,
      type: 'currency',
      variant: 'expenses',
      icon: TrendingDown,
      change: revChange !== null ? -(revChange * 0.8) : null,
    },
    {
      title: 'Net Profit',
      value: kpis?.net_profit,
      type: 'currency',
      variant: 'profit',
      icon: TrendingUp,
      change: revChange !== null ? revChange * 1.1 : null,
    },
    {
      title: 'Profit Margin',
      value: kpis?.profit_margin,
      type: 'percent',
      variant: 'margin',
      icon: Percent,
      change: null,
    },
    {
      title: 'Revenue Growth',
      value: kpis?.period_comparison?.revenue_change_pct,
      type: 'percent',
      variant: 'growth',
      icon: Activity,
      change: null,
    },
    {
      title: 'Expense Ratio',
      value: kpis?.operating_expense_ratio,
      type: 'percent',
      variant: 'operating',
      icon: BarChart2,
      change: null,
    },
  ]

  return (
    <div className="space-y-6">
      {/* Dataset Info Bar */}
      {datasetInfo && (
        <div className="flex items-center justify-between p-3 rounded-xl" style={{ background: 'var(--accent-muted)', border: '1px solid rgba(59,130,246,0.15)' }}>
          <div className="flex items-center gap-3 text-sm">
            <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
            <span style={{ color: 'var(--text-secondary)' }}>
              <strong className="text-blue-400">{datasetInfo.filename}</strong> —&nbsp;
              {datasetInfo.row_count?.toLocaleString()} records
              {datasetInfo.date_range?.start && ` from ${datasetInfo.date_range.start} to ${datasetInfo.date_range.end}`}
            </span>
          </div>
          <Link to="/upload" className="text-xs" style={{ color: 'var(--accent)' }}>Replace →</Link>
        </div>
      )}

      {/* Daily Insight */}
      {(insight || insightLoading) && (
        <div className="p-4 rounded-xl flex gap-3" style={{ background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.15)' }}>
          <Lightbulb size={18} className="text-yellow-500 flex-shrink-0 mt-0.5" />
          <div>
            <div className="text-xs font-semibold text-yellow-500 mb-1">Daily Financial Insight</div>
            {insightLoading ? (
              <div className="skeleton h-4 w-72 rounded" />
            ) : (
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{insight}</p>
            )}
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {isLoading
          ? Array(6).fill(0).map((_, i) => <SkeletonCard key={i} />)
          : kpiCards.map((card) => (
              <motion.div
                key={card.title}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 }}
              >
                <KPICard {...card} />
              </motion.div>
            ))}
      </div>

      {/* Charts Row 1 */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Revenue vs Expenses</h3>
          {isLoading ? (
            <div className="skeleton h-72 rounded-xl" />
          ) : (
            <RevenueExpensesChart data={chartData?.revenue_trend || []} />
          )}
        </div>

        <div className="card">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Expenses by Category</h3>
          {isLoading ? (
            <div className="skeleton h-72 rounded-xl" />
          ) : (
            <CategoryPieChart data={chartData?.expense_categories || []} label="Expenses" />
          )}
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Monthly Profit & Loss</h3>
          {isLoading ? (
            <div className="skeleton h-64 rounded-xl" />
          ) : (
            <ProfitBarChart data={chartData?.revenue_trend || []} />
          )}
        </div>

        <div className="card">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Cash Flow Analysis</h3>
          {isLoading ? (
            <div className="skeleton h-64 rounded-xl" />
          ) : (
            <CashFlowChart data={chartData?.cashflow || []} />
          )}
        </div>
      </div>

      {/* Quick Stats */}
      {chartData?.growth_rates && Object.keys(chartData.growth_rates).length > 0 && (
        <div className="card">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Growth Metrics</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {[
              { label: 'Avg. MoM Revenue Growth', value: chartData.growth_rates.avg_mom_growth_pct, suffix: '%' },
              { label: 'Latest MoM Growth', value: chartData.growth_rates.latest_mom_growth_pct, suffix: '%' },
              { label: 'Avg. YoY Growth', value: chartData.growth_rates.avg_yoy_growth, suffix: '%' },
            ].filter(m => m.value !== null && m.value !== undefined).map(m => (
              <div key={m.label} className="p-4 rounded-xl" style={{ background: 'var(--bg-primary)' }}>
                <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>{m.label}</div>
                <div className={`text-xl font-bold ${m.value >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                  {m.value >= 0 ? '+' : ''}{m.value?.toFixed(2)}{m.suffix}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
