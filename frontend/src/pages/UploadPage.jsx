import { useCallback, useState } from 'react'
import { motion } from 'framer-motion'
import { Upload, FileSpreadsheet, FileText, Database, CheckCircle, AlertCircle, Eye, ArrowRight } from 'lucide-react'
import { useData } from '@/context/DataContext'
import { useNavigate } from 'react-router-dom'
import Alert from '@/components/ui/Alert'
import LoadingSpinner from '@/components/ui/LoadingSpinner'

const ACCEPTED_FORMATS = [
  { ext: 'CSV', desc: 'Comma-separated values', icon: FileSpreadsheet, color: '#10B981' },
  { ext: 'XLSX/XLS', desc: 'Microsoft Excel workbook', icon: FileSpreadsheet, color: '#3B82F6' },
  { ext: 'PDF', desc: 'Financial statement PDF', icon: FileText, color: '#F59E0B' },
]

export default function UploadPage() {
  const { handleUpload, handleLoadDemo, isLoading, uploadProgress, error, columnMapping, datasetInfo } = useData()
  const [dragOver, setDragOver] = useState(false)
  const [uploadResult, setUploadResult] = useState(null)
  const navigate = useNavigate()

  const processFile = useCallback(async (file) => {
    // Client-side validation
    const allowedTypes = ['text/csv', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel', 'application/pdf']
    const allowedExts = ['.csv', '.xlsx', '.xls', '.pdf']
    const ext = '.' + file.name.split('.').pop().toLowerCase()

    if (!allowedExts.includes(ext)) {
      return
    }

    if (file.size > 50 * 1024 * 1024) {
      return
    }

    try {
      const result = await handleUpload(file)
      setUploadResult(result)
    } catch (e) {
      // error handled in context
    }
  }, [handleUpload])

  const onDrop = useCallback((e) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) processFile(file)
  }, [processFile])

  const onFileInput = useCallback((e) => {
    const file = e.target.files[0]
    if (file) processFile(file)
    e.target.value = ''
  }, [processFile])

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Demo button */}
      <div className="card flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'var(--accent-muted)' }}>
            <Database size={20} style={{ color: 'var(--accent)' }} />
          </div>
          <div>
            <div className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>Try with Demo Data</div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              3 years of realistic financial data — perfect for exploring all features
            </div>
          </div>
        </div>
        <button
          id="load-demo-btn"
          className="btn btn-primary"
          onClick={async () => {
            const result = await handleLoadDemo()
            if (result) navigate('/dashboard')
          }}
          disabled={isLoading}
        >
          {isLoading ? <LoadingSpinner size="sm" /> : 'Load Demo Dataset'}
        </button>
      </div>

      {/* Upload Zone */}
      <div
        id="upload-zone"
        className={`upload-zone ${dragOver ? 'drag-over' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        onClick={() => !isLoading && document.getElementById('file-input')?.click()}
      >
        <input
          id="file-input"
          type="file"
          className="hidden"
          accept=".csv,.xlsx,.xls,.pdf"
          onChange={onFileInput}
          disabled={isLoading}
        />

        {isLoading ? (
          <div className="flex flex-col items-center gap-4">
            <LoadingSpinner size="lg" />
            <div>
              <div className="text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>Processing your file...</div>
              {uploadProgress > 0 && (
                <div className="w-48 mx-auto">
                  <div className="flex justify-between text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                    <span>Uploading</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="h-1.5 rounded-full" style={{ background: 'var(--border)' }}>
                    <div
                      className="h-full rounded-full bg-blue-500 transition-all"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
              style={{ background: 'var(--accent-muted)' }}>
              <Upload size={24} style={{ color: 'var(--accent)' }} />
            </div>
            <h3 className="text-base font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>
              Drop your financial file here
            </h3>
            <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
              or click to browse — CSV, Excel, or PDF supported
            </p>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Maximum file size: 50MB
            </div>
          </>
        )}
      </div>

      {/* Error */}
      {error && <Alert type="error" title="Upload failed" message={error} />}

      {/* Success */}
      {uploadResult && !error && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="card"
        >
          <div className="flex items-center gap-3 mb-4">
            <CheckCircle size={20} className="text-emerald-500" />
            <h3 className="font-semibold" style={{ color: 'var(--text-primary)' }}>
              File processed successfully
            </h3>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
            {[
              { label: 'Rows', value: uploadResult.row_count?.toLocaleString() },
              { label: 'Columns', value: uploadResult.column_count },
              { label: 'File Type', value: uploadResult.file_type?.toUpperCase() },
              { label: 'Size', value: `${(uploadResult.file_size / 1024).toFixed(1)} KB` },
            ].map(({ label, value }) => (
              <div key={label} className="p-3 rounded-xl" style={{ background: 'var(--bg-primary)' }}>
                <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>{label}</div>
                <div className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>{value}</div>
              </div>
            ))}
          </div>

          {/* Column Mapping */}
          <div className="mb-5">
            <h4 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>Detected Column Mapping</h4>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
              {Object.entries(uploadResult.column_mapping || {}).map(([role, col]) => (
                <div key={role} className="p-2 rounded-lg" style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)' }}>
                  <div className="text-xs font-medium capitalize" style={{ color: 'var(--accent)' }}>{role}</div>
                  <div className="text-xs mt-0.5 truncate" style={{ color: col ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                    {col === '__computed__' ? '(computed)' : col || 'Not detected'}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            id="go-to-dashboard-btn"
            className="btn btn-primary w-full"
            onClick={() => navigate('/dashboard')}
          >
            View Dashboard
            <ArrowRight size={18} />
          </button>
        </motion.div>
      )}

      {/* Supported Formats */}
      <div className="card">
        <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Supported File Formats</h3>
        <div className="grid md:grid-cols-3 gap-4">
          {ACCEPTED_FORMATS.map(f => (
            <div key={f.ext} className="flex items-start gap-3 p-3 rounded-xl" style={{ background: 'var(--bg-primary)' }}>
              <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                style={{ background: `${f.color}18` }}>
                <f.icon size={18} style={{ color: f.color }} />
              </div>
              <div>
                <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{f.ext}</div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{f.desc}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 p-3 rounded-xl" style={{ background: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.15)' }}>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            <strong className="text-blue-400">Column Detection:</strong> We automatically detect date, revenue, expense, profit, and category columns.
            If detection fails, you can manually map columns after upload. Your data never leaves your session.
          </p>
        </div>
      </div>
    </div>
  )
}
