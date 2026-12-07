import { NavLink, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, TrendingUp, Bot, BarChart3, AlertTriangle,
  FileText, Settings, ChevronLeft, ChevronRight, Zap, Upload
} from 'lucide-react'
import { useData } from '@/context/DataContext'

const NAV_ITEMS = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Overview' },
  { to: '/analysis', icon: TrendingUp, label: 'Financial Analysis' },
  { to: '/ai-analyst', icon: Bot, label: 'AI Analyst' },
  { to: '/forecasting', icon: BarChart3, label: 'Forecasting' },
  { to: '/anomaly', icon: AlertTriangle, label: 'Anomaly Detection' },
  { to: '/reports', icon: FileText, label: 'Reports' },
]

export default function Sidebar({ collapsed, onToggle, mobileOpen, onMobileClose }) {
  const { hasData, datasetInfo } = useData()

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-white/5">
        <div className="w-9 h-9 rounded-xl bg-blue-500 flex items-center justify-center flex-shrink-0 shadow-lg shadow-blue-500/30">
          <Zap size={18} className="text-white" />
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
            >
              <div className="text-white font-bold text-base leading-tight" style={{ fontFamily: 'var(--font-display)' }}>
                FinSight AI
              </div>
              <div className="text-xs text-slate-500 mt-0.5">Financial Intelligence</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {/* Upload Link */}
        <NavLink
          to="/upload"
          className={({ isActive }) =>
            `sidebar-link ${isActive ? 'active' : ''}`
          }
          title={collapsed ? 'Upload Data' : undefined}
        >
          <Upload size={18} className="flex-shrink-0" />
          <AnimatePresence>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="text-sm"
              >
                Upload Data
              </motion.span>
            )}
          </AnimatePresence>
        </NavLink>

        {/* Divider */}
        <div className="border-t border-white/5 my-2" />

        {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? 'active' : ''}`
            }
            title={collapsed ? label : undefined}
          >
            <Icon size={18} className="flex-shrink-0" />
            <AnimatePresence>
              {!collapsed && (
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="text-sm"
                >
                  {label}
                </motion.span>
              )}
            </AnimatePresence>
          </NavLink>
        ))}
      </nav>

      {/* Dataset Status */}
      {!collapsed && hasData && (
        <div className="px-3 pb-3">
          <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-3">
            <div className="text-xs text-blue-400 font-semibold mb-1">Active Dataset</div>
            <div className="text-xs text-slate-400 truncate">{datasetInfo?.filename || 'Dataset loaded'}</div>
            <div className="text-xs text-slate-500 mt-0.5">{datasetInfo?.row_count?.toLocaleString()} records</div>
          </div>
        </div>
      )}

      {/* Settings + Collapse */}
      <div className="px-3 pb-4 space-y-1 border-t border-white/5 pt-3">
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `sidebar-link ${isActive ? 'active' : ''}`
          }
          title={collapsed ? 'Settings' : undefined}
        >
          <Settings size={18} className="flex-shrink-0" />
          <AnimatePresence>
            {!collapsed && (
              <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                Settings
              </motion.span>
            )}
          </AnimatePresence>
        </NavLink>

        <button
          onClick={onToggle}
          className="sidebar-link w-full"
          title={collapsed ? 'Expand' : 'Collapse'}
        >
          {collapsed ? <ChevronRight size={18} /> : (
            <>
              <ChevronLeft size={18} />
              <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }}>Collapse</motion.span>
            </>
          )}
        </button>
      </div>
    </aside>
  )
}
