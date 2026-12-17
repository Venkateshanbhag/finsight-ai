import { Moon, Sun, LogOut, Menu } from 'lucide-react'
import { useTheme } from '@/context/ThemeContext'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useData } from '@/context/DataContext'

const PAGE_TITLES = {
  '/dashboard': { title: 'Overview', subtitle: 'Financial performance at a glance' },
  '/analysis': { title: 'Financial Analysis', subtitle: 'Deep dive into your data' },
  '/ai-analyst': { title: 'AI Analyst', subtitle: 'Ask anything about your finances' },
  '/forecasting': { title: 'Forecasting', subtitle: 'Predict future financial trends' },
  '/anomaly': { title: 'Anomaly Detection', subtitle: 'Identify unusual financial patterns' },
  '/reports': { title: 'Reports', subtitle: 'Generate and download financial reports' },
  '/upload': { title: 'Upload Data', subtitle: 'Import your financial dataset' },
  '/settings': { title: 'Settings', subtitle: 'Configure your preferences' },
}

export default function Header({ onMenuToggle }) {
  const { theme, toggleTheme } = useTheme()
  const { user, signOut } = useAuth()
  const { clearData } = useData()
  const location = useLocation()
  const navigate = useNavigate()
  const pageInfo = PAGE_TITLES[location.pathname] || { title: 'FinSight AI', subtitle: '' }

  const handleSignOut = () => {
    clearData()
    signOut()
    navigate('/', { replace: true })
  }

  return (
    <header
      className="sticky top-0 z-40 flex items-center justify-between px-6 py-4 border-b"
      style={{
        background: 'var(--bg-secondary)',
        borderColor: 'var(--border)',
        backdropFilter: 'blur(12px)',
      }}
    >
      {/* Left: Mobile menu + Title */}
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuToggle}
          className="btn btn-ghost p-2 md:hidden"
          aria-label="Toggle menu"
        >
          <Menu size={20} />
        </button>
        <div>
          <h1
            className="text-lg font-bold"
            style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}
          >
            {pageInfo.title}
          </h1>
          {pageInfo.subtitle && (
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {pageInfo.subtitle}
            </p>
          )}
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2">
        <span className="hidden sm:inline text-xs text-slate-500 max-w-40 truncate">{user?.email}</span>
        <button onClick={handleSignOut} className="btn btn-ghost p-2.5 rounded-xl" aria-label="Sign out" title="Sign out">
          <LogOut size={18} style={{ color: 'var(--text-secondary)' }} />
        </button>
        {/* Theme Toggle */}
        <button
          id="theme-toggle"
          onClick={toggleTheme}
          className="btn btn-ghost p-2.5 rounded-xl"
          aria-label="Toggle theme"
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? (
            <Sun size={18} style={{ color: 'var(--text-secondary)' }} />
          ) : (
            <Moon size={18} style={{ color: 'var(--text-secondary)' }} />
          )}
        </button>
      </div>
    </header>
  )
}
