import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Zap, TrendingUp, Bot, ShieldCheck, BarChart3, FileText,
  ArrowRight, ChevronRight, CheckCircle, Star
} from 'lucide-react'
import { RevenueExpensesChart } from '@/components/charts/FinancialCharts'

// Demo chart data for landing page
const DEMO_CHART_DATA = [
  { period: 'Jan', revenue: 148500, expenses: 98700 },
  { period: 'Feb', revenue: 158200, expenses: 103800 },
  { period: 'Mar', revenue: 175500, expenses: 115000 },
  { period: 'Apr', revenue: 169000, expenses: 109200 },
  { period: 'May', revenue: 191000, expenses: 124500 },
  { period: 'Jun', revenue: 213000, expenses: 138700 },
  { period: 'Jul', revenue: 203500, expenses: 132000 },
  { period: 'Aug', revenue: 220000, expenses: 143000 },
  { period: 'Sep', revenue: 235000, expenses: 152000 },
]

const FEATURES = [
  {
    icon: Bot,
    title: 'AI Financial Analyst',
    description: 'Ask questions about your finances in plain English. Get accurate answers backed by real calculations — never fabricated.',
    color: '#3B82F6',
  },
  {
    icon: BarChart3,
    title: 'Predictive Forecasting',
    description: 'Revenue, expense, and profit projections using machine learning models with transparent confidence metrics.',
    color: '#10B981',
  },
  {
    icon: ShieldCheck,
    title: 'Anomaly Detection',
    description: 'Automatically surface unusual transactions, spending spikes, and potential duplicates before they become problems.',
    color: '#8B5CF6',
  },
  {
    icon: FileText,
    title: 'AI-Powered Reports',
    description: 'Generate professional financial reports in PDF and Excel format, complete with an AI-written executive summary.',
    color: '#F59E0B',
  },
  {
    icon: TrendingUp,
    title: 'Interactive Dashboards',
    description: 'Real-time KPIs, trend charts, and cash flow analysis — all updated dynamically from your uploaded data.',
    color: '#EC4899',
  },
  {
    icon: Zap,
    title: 'Smart Data Import',
    description: 'Upload CSV, Excel, or PDF files. Our pipeline auto-detects columns, cleans data, and starts analysis instantly.',
    color: '#06B6D4',
  },
]

const HOW_IT_WORKS = [
  { step: '01', title: 'Upload Your Data', desc: 'Import CSV, Excel, or PDF financial files. We handle cleaning and validation automatically.' },
  { step: '02', title: 'Instant Analysis', desc: 'KPIs, trends, and anomalies are computed immediately from your real data.' },
  { step: '03', title: 'Ask Anything', desc: 'Chat with our AI analyst. Get clear answers with actual numbers from your dataset.' },
  { step: '04', title: 'Generate Reports', desc: 'Download professional PDF or Excel reports with AI-written executive summaries.' },
]

const TECH_STACK = [
  'React + Vite', 'FastAPI', 'Python', 'Scikit-learn', 'LangChain', 'Groq LLM', 'Recharts', 'SQLAlchemy'
]

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0 },
}

export default function LandingPage() {
  return (
    <div
      className="min-h-screen"
      style={{
        background: '#0A0F1E',
        color: '#F1F5F9',
        fontFamily: 'var(--font-sans)',
      }}
    >
      {/* ===================== NAVBAR ===================== */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 py-4 border-b border-white/5"
        style={{ background: 'rgba(10, 15, 30, 0.85)', backdropFilter: 'blur(12px)' }}>
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-500 flex items-center justify-center shadow-lg shadow-blue-500/30">
            <Zap size={16} className="text-white" />
          </div>
          <span className="font-bold text-white text-base" style={{ fontFamily: 'var(--font-display)' }}>
            FinSight AI
          </span>
        </div>
        <div className="hidden md:flex items-center gap-6">
          {['Features', 'How It Works', 'Technology'].map(item => (
            <a key={item} href={`#${item.toLowerCase().replace(/\s+/g, '-')}`}
              className="text-sm text-slate-400 hover:text-white transition-colors">
              {item}
            </a>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <Link to="/dashboard" className="btn btn-ghost text-sm py-2 px-4">
            Sign In
          </Link>
          <Link to="/upload" className="btn btn-primary text-sm py-2 px-4">
            Get Started
          </Link>
        </div>
      </nav>

      {/* ===================== HERO ===================== */}
      <section className="relative pt-32 pb-20 px-8 overflow-hidden">
        {/* Background glow */}
        <div className="hero-glow" style={{ top: '-200px', left: '50%', transform: 'translateX(-50%)' }} />
        <div className="absolute inset-0" style={{
          background: 'radial-gradient(ellipse at 50% 0%, rgba(59,130,246,0.08) 0%, transparent 60%)'
        }} />

        <div className="max-w-6xl mx-auto relative">
          <motion.div
            className="text-center mb-16"
            initial="hidden"
            animate="visible"
            variants={{ visible: { transition: { staggerChildren: 0.1 } } }}
          >
            <motion.div variants={fadeUp}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-blue-500/30 bg-blue-500/10 text-blue-400 text-sm font-medium mb-6">
              <Zap size={14} />
              AI-Powered Financial Intelligence
            </motion.div>

            <motion.h1
              variants={fadeUp}
              className="text-5xl md:text-6xl font-bold mb-6 leading-tight"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Understand Your Numbers.
              <br />
              <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                Predict Your Future.
              </span>
            </motion.h1>

            <motion.p variants={fadeUp} className="text-lg text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed">
              Turn complex financial data into clear insights, intelligent forecasts and smarter business decisions.
              Upload your data. Ask questions. Get answers.
            </motion.p>

            <motion.div variants={fadeUp} className="flex flex-wrap items-center justify-center gap-4">
              <Link to="/upload" id="hero-get-started" className="btn btn-primary text-base px-7 py-3">
                Get Started Free
                <ArrowRight size={18} />
              </Link>
              <Link to="/dashboard" id="hero-explore-demo" className="btn btn-ghost text-base px-7 py-3">
                Explore Demo
                <ChevronRight size={18} />
              </Link>
            </motion.div>

            <motion.div variants={fadeUp} className="flex items-center justify-center gap-6 mt-8">
              {['No credit card required', 'Free demo dataset', 'Real AI analysis'].map(t => (
                <div key={t} className="flex items-center gap-2 text-sm text-slate-500">
                  <CheckCircle size={14} className="text-emerald-500" />
                  {t}
                </div>
              ))}
            </motion.div>
          </motion.div>

          {/* Demo Chart Preview */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.6 }}
            className="relative max-w-4xl mx-auto"
          >
            <div
              className="rounded-2xl border p-6"
              style={{
                background: '#111827',
                borderColor: '#1E293B',
                boxShadow: '0 25px 60px rgba(0,0,0,0.5), 0 0 0 1px rgba(59,130,246,0.1)',
              }}
            >
              {/* Fake browser chrome */}
              <div className="flex items-center justify-between gap-2 mb-5 pb-4 border-b border-white/5">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-500/70" />
                  <div className="w-3 h-3 rounded-full bg-yellow-500/70" />
                  <div className="w-3 h-3 rounded-full bg-green-500/70" />
                  <div className="ml-4 h-6 rounded bg-white/5 w-40 hidden sm:block" />
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-500 hidden sm:inline">FinSight AI — Financial Dashboard</span>
                  <span className="bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-semibold px-3 py-1 rounded-full">
                    ✓ Real-time Analysis
                  </span>
                </div>
              </div>

              {/* KPI Mini cards */}
              <div className="grid grid-cols-3 gap-3 mb-5">
                {[
                  { label: 'Total Revenue', value: '$1.84M', color: '#3B82F6', change: '+18.2%' },
                  { label: 'Net Profit', value: '$598K', color: '#10B981', change: '+22.4%' },
                  { label: 'Profit Margin', value: '32.5%', color: '#8B5CF6', change: '+3.1%' },
                ].map(k => (
                  <div key={k.label} className="p-3 rounded-xl" style={{ background: '#1A2235', border: '1px solid #1E293B' }}>
                    <div className="text-xs text-slate-500 mb-1">{k.label}</div>
                    <div className="text-lg font-bold text-white">{k.value}</div>
                    <div className="text-xs font-medium mt-0.5" style={{ color: k.color }}>{k.change}</div>
                  </div>
                ))}
              </div>

              {/* Chart */}
              <div>
                <div className="text-sm font-semibold text-slate-300 mb-3">Revenue vs Expenses — 2024</div>
                <RevenueExpensesChart data={DEMO_CHART_DATA} />
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ===================== FEATURES ===================== */}
      <section id="features" className="py-24 px-8" style={{ background: '#0D1424' }}>
        <div className="max-w-6xl mx-auto">
          <motion.div
            className="text-center mb-16"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <div className="text-blue-400 text-sm font-semibold uppercase tracking-widest mb-3">Features</div>
            <h2 className="text-4xl font-bold mb-4" style={{ fontFamily: 'var(--font-display)' }}>
              Everything you need to understand your finances
            </h2>
            <p className="text-slate-400 max-w-xl mx-auto">
              A complete financial intelligence platform built for professionals who need real insights, not generic dashboards.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08, duration: 0.4 }}
                className="p-6 rounded-2xl border hover:border-opacity-60 transition-all duration-300 hover:-translate-y-1"
                style={{ background: '#111827', borderColor: '#1E293B' }}
              >
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center mb-4"
                  style={{ background: `${f.color}18` }}
                >
                  <f.icon size={22} style={{ color: f.color }} />
                </div>
                <h3 className="text-base font-semibold text-white mb-2">{f.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{f.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ===================== HOW IT WORKS ===================== */}
      <section id="how-it-works" className="py-24 px-8">
        <div className="max-w-5xl mx-auto">
          <motion.div
            className="text-center mb-16"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <div className="text-blue-400 text-sm font-semibold uppercase tracking-widest mb-3">How It Works</div>
            <h2 className="text-4xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>
              From data to insights in minutes
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-4 gap-6">
            {HOW_IT_WORKS.map((step, i) => (
              <motion.div
                key={step.step}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="text-center"
              >
                <div className="w-14 h-14 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mx-auto mb-4">
                  <span className="text-blue-400 font-bold text-lg">{step.step}</span>
                </div>
                <h3 className="text-base font-semibold text-white mb-2">{step.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{step.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ===================== TECHNOLOGY ===================== */}
      <section id="technology" className="py-20 px-8" style={{ background: '#0D1424' }}>
        <div className="max-w-5xl mx-auto text-center">
          <div className="text-blue-400 text-sm font-semibold uppercase tracking-widest mb-3">Technology</div>
          <h2 className="text-3xl font-bold mb-10" style={{ fontFamily: 'var(--font-display)' }}>
            Built with modern technology
          </h2>
          <div className="flex flex-wrap justify-center gap-3">
            {TECH_STACK.map(tech => (
              <div
                key={tech}
                className="px-4 py-2 rounded-xl border text-sm text-slate-300"
                style={{ background: '#111827', borderColor: '#1E293B' }}
              >
                {tech}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===================== CTA ===================== */}
      <section className="py-24 px-8 text-center">
        <div className="max-w-2xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl font-bold mb-4" style={{ fontFamily: 'var(--font-display)' }}>
              Ready to understand your numbers?
            </h2>
            <p className="text-slate-400 mb-8">
              Upload your financial data and get AI-powered insights in seconds. No credit card required.
            </p>
            <div className="flex items-center justify-center gap-4">
              <Link to="/upload" className="btn btn-primary text-base px-8 py-3">
                Start Free Analysis
                <ArrowRight size={18} />
              </Link>
              <Link to="/dashboard" className="btn btn-ghost text-base px-8 py-3">
                View Demo
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ===================== FOOTER ===================== */}
      <footer className="py-10 px-8 border-t" style={{ borderColor: '#1E293B', background: '#0A0F1E' }}>
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-blue-500 flex items-center justify-center">
              <Zap size={14} className="text-white" />
            </div>
            <span className="font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>FinSight AI</span>
          </div>
          <p className="text-sm text-slate-500">
            "Your Financial Data. One Intelligent Perspective."
          </p>
          <p className="text-sm text-slate-600">
            © {new Date().getFullYear()} FinSight AI. Built for portfolio demonstration.
          </p>
        </div>
      </footer>
    </div>
  )
}
