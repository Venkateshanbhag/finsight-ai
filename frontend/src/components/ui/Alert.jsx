import { AlertCircle, Info, CheckCircle, AlertTriangle } from 'lucide-react'

const variants = {
  error: {
    bg: 'rgba(239, 68, 68, 0.08)',
    border: 'rgba(239, 68, 68, 0.2)',
    icon: AlertCircle,
    iconColor: '#EF4444',
    titleColor: '#EF4444',
  },
  success: {
    bg: 'rgba(16, 185, 129, 0.08)',
    border: 'rgba(16, 185, 129, 0.2)',
    icon: CheckCircle,
    iconColor: '#10B981',
    titleColor: '#10B981',
  },
  warning: {
    bg: 'rgba(245, 158, 11, 0.08)',
    border: 'rgba(245, 158, 11, 0.2)',
    icon: AlertTriangle,
    iconColor: '#F59E0B',
    titleColor: '#F59E0B',
  },
  info: {
    bg: 'rgba(59, 130, 246, 0.08)',
    border: 'rgba(59, 130, 246, 0.2)',
    icon: Info,
    iconColor: '#3B82F6',
    titleColor: '#3B82F6',
  },
}

export default function Alert({ type = 'info', title, message, className = '' }) {
  const v = variants[type] || variants.info
  const Icon = v.icon

  return (
    <div
      className={`flex gap-3 p-4 rounded-xl border ${className}`}
      style={{ background: v.bg, borderColor: v.border }}
    >
      <Icon size={18} style={{ color: v.iconColor, flexShrink: 0, marginTop: 2 }} />
      <div>
        {title && (
          <div className="text-sm font-semibold mb-0.5" style={{ color: v.titleColor }}>
            {title}
          </div>
        )}
        {message && (
          <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {message}
          </div>
        )}
      </div>
    </div>
  )
}
