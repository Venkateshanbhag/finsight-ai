import { createContext, useContext, useState, useCallback, useEffect } from 'react'
import { loadDemoData, uploadFile, getKPIs, getChartData, getDatasetSummary } from '@/services/api'
import toast from 'react-hot-toast'

const DataContext = createContext()

export const DataProvider = ({ children }) => {
  const [sessionId, setSessionId] = useState(() => sessionStorage.getItem('finsight-session') || null)
  const [isLoading, setIsLoading] = useState(false)
  const [kpis, setKpis] = useState(null)
  const [chartData, setChartData] = useState(null)
  const [datasetInfo, setDatasetInfo] = useState(null)
  const [columnMapping, setColumnMapping] = useState(null)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [error, setError] = useState(null)

  const persistSession = useCallback((id) => {
    setSessionId(id)
    if (id) {
      sessionStorage.setItem('finsight-session', id)
    } else {
      sessionStorage.removeItem('finsight-session')
    }
  }, [])

  const loadData = useCallback(async (id, silent = false) => {
    try {
      setIsLoading(true)
      setError(null)
      const [kpisRes, chartsRes, summaryRes] = await Promise.all([
        getKPIs(id),
        getChartData(id),
        getDatasetSummary(id),
      ])
      setKpis(kpisRes.data.kpis)
      setChartData(chartsRes.data)
      setDatasetInfo(summaryRes.data)
      setColumnMapping(summaryRes.data.column_mapping)
    } catch (err) {
      if (silent) {
        persistSession(null)
      } else {
        setError(err.message)
        toast.error(`Failed to load data: ${err.message}`)
      }
    } finally {
      setIsLoading(false)
    }
  }, [persistSession])

  useEffect(() => {
    if (sessionId && !kpis) {
      loadData(sessionId, true)
    }
  }, [])

  const handleUpload = useCallback(async (file) => {
    setIsLoading(true)
    setError(null)
    setUploadProgress(0)
    try {
      const res = await uploadFile(file, setUploadProgress)
      const { session_id, kpis: k, column_mapping } = res.data
      persistSession(session_id)
      setKpis(k)
      setColumnMapping(column_mapping)
      await loadData(session_id)
      toast.success(`Successfully loaded ${res.data.row_count} records from ${file.name}`)
      return res.data
    } catch (err) {
      setError(err.message)
      toast.error(err.message)
      throw err
    } finally {
      setIsLoading(false)
      setUploadProgress(0)
    }
  }, [persistSession, loadData])

  const handleLoadDemo = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await loadDemoData()
      const { session_id, kpis: k, column_mapping } = res.data
      persistSession(session_id)
      setKpis(k)
      setColumnMapping(column_mapping)
      await loadData(session_id)
      toast.success('Demo dataset loaded successfully!')
      return res.data
    } catch (err) {
      setError(err.message)
      toast.error(err.message)
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [persistSession, loadData])

  const clearData = useCallback(() => {
    persistSession(null)
    setKpis(null)
    setChartData(null)
    setDatasetInfo(null)
    setColumnMapping(null)
    setError(null)
  }, [persistSession])

  const refreshData = useCallback(async () => {
    if (sessionId) await loadData(sessionId)
  }, [sessionId, loadData])

  return (
    <DataContext.Provider value={{
      sessionId,
      isLoading,
      kpis,
      chartData,
      datasetInfo,
      columnMapping,
      uploadProgress,
      error,
      hasData: Boolean(sessionId && kpis),
      handleUpload,
      handleLoadDemo,
      clearData,
      refreshData,
      loadData,
    }}>
      {children}
    </DataContext.Provider>
  )
}

export const useData = () => {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData must be used within DataProvider')
  return ctx
}
