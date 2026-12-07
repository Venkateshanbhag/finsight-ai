export default function LoadingSpinner({ size = 'md', text }) {
  const sizes = {
    sm: 'w-4 h-4 border-2',
    md: 'w-8 h-8 border-2',
    lg: 'w-12 h-12 border-3',
  }

  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <div
        className={`${sizes[size]} rounded-full border-blue-500 border-t-transparent animate-spin`}
      />
      {text && (
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{text}</p>
      )}
    </div>
  )
}

export function PageLoader({ text = 'Loading...' }) {
  return (
    <div className="flex items-center justify-center min-h-64">
      <LoadingSpinner size="lg" text={text} />
    </div>
  )
}

export function SkeletonCard() {
  return (
    <div className="card">
      <div className="skeleton h-4 w-24 mb-3 rounded" />
      <div className="skeleton h-8 w-36 mb-2 rounded" />
      <div className="skeleton h-3 w-28 rounded" />
    </div>
  )
}

export function SkeletonChart() {
  return (
    <div className="card">
      <div className="skeleton h-5 w-40 mb-4 rounded" />
      <div className="skeleton h-64 w-full rounded-xl" />
    </div>
  )
}
