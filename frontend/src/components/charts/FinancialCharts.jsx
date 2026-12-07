import {
  LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine
} from 'recharts'

// Theme-aware colors
const CHART_COLORS = {
  revenue: '#3B82F6',
  expenses: '#EF4444',
  profit: '#10B981',
  predicted: '#8B5CF6',
  neutral: ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4', '#EF4444'],
}

const tooltipStyle = {
  backgroundColor: '#1A2235',
  border: '1px solid #1E293B',
  borderRadius: '12px',
  color: '#F1F5F9',
  fontSize: '13px',
  padding: '10px 14px',
}

const formatCurrency = (v) =>
  v >= 1000000
    ? `$${(v / 1000000).toFixed(1)}M`
    : v >= 1000
    ? `$${(v / 1000).toFixed(1)}K`
    : `$${v?.toFixed(0)}`

const formatPercent = (v) => `${v?.toFixed(1)}%`

// ============================================================
// Revenue vs Expenses Area Chart
// ============================================================
export function RevenueExpensesChart({ data }) {
  if (!data || data.length === 0) return <EmptyChart text="No trend data available" />

  return (
    <ResponsiveContainer width="100%" height={300}>
      <AreaChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 10 }}>
        <defs>
          <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={CHART_COLORS.revenue} stopOpacity={0.3} />
            <stop offset="95%" stopColor={CHART_COLORS.revenue} stopOpacity={0} />
          </linearGradient>
          <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={CHART_COLORS.expenses} stopOpacity={0.3} />
            <stop offset="95%" stopColor={CHART_COLORS.expenses} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
        <XAxis dataKey="period" tick={{ fill: '#64748B', fontSize: 11 }} tickLine={false} axisLine={false} />
        <YAxis tickFormatter={formatCurrency} tick={{ fill: '#64748B', fontSize: 11 }} tickLine={false} axisLine={false} />
        <Tooltip contentStyle={tooltipStyle} formatter={(v) => [formatCurrency(v)]} />
        <Legend wrapperStyle={{ fontSize: '13px', paddingTop: '12px' }} />
        <Area type="monotone" dataKey="revenue" stroke={CHART_COLORS.revenue} fill="url(#revGrad)" strokeWidth={2} name="Revenue" dot={false} />
        <Area type="monotone" dataKey="expenses" stroke={CHART_COLORS.expenses} fill="url(#expGrad)" strokeWidth={2} name="Expenses" dot={false} />
      </AreaChart>
    </ResponsiveContainer>
  )
}

// ============================================================
// Profit Bar Chart
// ============================================================
export function ProfitBarChart({ data }) {
  if (!data || data.length === 0) return <EmptyChart text="No profit data available" />

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 10 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
        <XAxis dataKey="period" tick={{ fill: '#64748B', fontSize: 11 }} tickLine={false} axisLine={false} />
        <YAxis tickFormatter={formatCurrency} tick={{ fill: '#64748B', fontSize: 11 }} tickLine={false} axisLine={false} />
        <Tooltip contentStyle={tooltipStyle} formatter={(v) => [formatCurrency(v)]} />
        <ReferenceLine y={0} stroke="#475569" strokeWidth={1} />
        <Bar dataKey="profit" name="Net Profit" radius={[4, 4, 0, 0]}>
          {data.map((entry, index) => (
            <Cell key={index} fill={entry.profit >= 0 ? CHART_COLORS.profit : CHART_COLORS.expenses} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

// ============================================================
// Category Pie Chart
// ============================================================
export function CategoryPieChart({ data, label = 'Expenses' }) {
  if (!data || data.length === 0) return <EmptyChart text={`No ${label.toLowerCase()} categories`} />

  return (
    <ResponsiveContainer width="100%" height={280}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={100}
          paddingAngle={3}
          dataKey="value"
          nameKey="category"
        >
          {data.map((entry, index) => (
            <Cell key={index} fill={CHART_COLORS.neutral[index % CHART_COLORS.neutral.length]} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={tooltipStyle}
          formatter={(v, name, props) => [
            `$${Number(v).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
            props.payload.category,
          ]}
        />
        <Legend
          formatter={(value, entry) => (
            <span style={{ color: '#94A3B8', fontSize: '12px' }}>
              {entry.payload.category} ({entry.payload.percentage?.toFixed(1)}%)
            </span>
          )}
        />
      </PieChart>
    </ResponsiveContainer>
  )
}

// ============================================================
// Cash Flow Line Chart
// ============================================================
export function CashFlowChart({ data }) {
  if (!data || data.length === 0) return <EmptyChart text="No cash flow data available" />

  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 10 }}>
        <defs>
          <linearGradient id="cashGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
        <XAxis dataKey="period" tick={{ fill: '#64748B', fontSize: 11 }} tickLine={false} axisLine={false} />
        <YAxis tickFormatter={formatCurrency} tick={{ fill: '#64748B', fontSize: 11 }} tickLine={false} axisLine={false} />
        <Tooltip contentStyle={tooltipStyle} formatter={(v) => [formatCurrency(v)]} />
        <Legend wrapperStyle={{ fontSize: '13px' }} />
        <ReferenceLine y={0} stroke="#475569" />
        <Line type="monotone" dataKey="net_cashflow" stroke="#3B82F6" strokeWidth={2} dot={false} name="Net Cash Flow" />
        <Line type="monotone" dataKey="cumulative_cashflow" stroke="#10B981" strokeWidth={2} dot={false} name="Cumulative Cash Flow" strokeDasharray="5 5" />
      </LineChart>
    </ResponsiveContainer>
  )
}

// ============================================================
// Forecast Chart
// ============================================================
export function ForecastChart({ historical, forecast }) {
  if (!historical || historical.length === 0) return <EmptyChart text="Run a forecast to see predictions" />

  const combined = [
    ...historical.map(d => ({ ...d, type: 'historical' })),
    ...forecast.map(d => ({ ...d, type: 'forecast' })),
  ]

  return (
    <ResponsiveContainer width="100%" height={320}>
      <LineChart data={combined} margin={{ top: 5, right: 20, bottom: 5, left: 10 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
        <XAxis dataKey="period" tick={{ fill: '#64748B', fontSize: 10 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
        <YAxis tickFormatter={formatCurrency} tick={{ fill: '#64748B', fontSize: 11 }} tickLine={false} axisLine={false} />
        <Tooltip contentStyle={tooltipStyle} formatter={(v) => [formatCurrency(v)]} />
        <Legend wrapperStyle={{ fontSize: '13px' }} />
        <Line type="monotone" dataKey="actual" stroke={CHART_COLORS.revenue} strokeWidth={2} dot={false} name="Actual" connectNulls={false} />
        <Line type="monotone" dataKey="predicted" stroke={CHART_COLORS.predicted} strokeWidth={2} dot={false} name="Predicted" strokeDasharray="4 4" />
      </LineChart>
    </ResponsiveContainer>
  )
}

// ============================================================
// Empty state
// ============================================================
function EmptyChart({ text }) {
  return (
    <div className="flex items-center justify-center h-64">
      <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{text}</p>
    </div>
  )
}
