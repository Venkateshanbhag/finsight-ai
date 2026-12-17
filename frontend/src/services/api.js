import axios from 'axios'
import toast from 'react-hot-toast'

const api = axios.create({
  baseURL: '/api',
  timeout: 60000,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('finsight-access-token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.detail ||
      error.response?.data?.message ||
      error.message ||
      'An unexpected error occurred'
    console.error('API Error:', message)
    const apiError = new Error(message)
    apiError.status = error.response?.status
    return Promise.reject(apiError)
  }
)

// ==================================================
// Authentication API
// ==================================================
export const register = (data) => api.post('/auth/register', data)
export const login = (data) => api.post('/auth/login', data)
export const getCurrentUser = () => api.get('/auth/me')

// ==================================================
// Upload API
// ==================================================
export const uploadFile = (file, onProgress) => {
  const formData = new FormData()
  formData.append('file', file)
  return api.post('/upload/file', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (e) => {
      if (onProgress) onProgress(Math.round((e.loaded * 100) / e.total))
    },
  })
}

export const loadDemoData = () => api.get('/upload/demo')
export const getSessionInfo = (sessionId) => api.get(`/upload/session/${sessionId}`)
export const clearSession = (sessionId) => api.delete(`/upload/session/${sessionId}`)
export const updateColumnMapping = (sessionId, mapping) =>
  api.post(`/upload/map-columns/${sessionId}`, mapping)

// ==================================================
// Dashboard API
// ==================================================
export const getKPIs = (sessionId) => api.get(`/dashboard/kpis/${sessionId}`)
export const getChartData = (sessionId) => api.get(`/dashboard/charts/${sessionId}`)
export const getDatasetSummary = (sessionId) => api.get(`/dashboard/summary/${sessionId}`)

// ==================================================
// AI Analyst API
// ==================================================
export const askQuestion = (sessionId, question) =>
  api.post('/ai/ask', { session_id: sessionId, question })
export const getConversationHistory = (sessionId) => api.get(`/ai/history/${sessionId}`)
export const clearConversation = (sessionId) => api.delete(`/ai/history/${sessionId}`)
export const getSuggestedQuestions = () => api.get('/ai/suggested-questions')
export const getDailyInsight = (sessionId) => api.get(`/ai/insight/${sessionId}`)

// ==================================================
// Forecasting API
// ==================================================
export const runForecast = (data) => api.post('/forecast/run', data)
export const getForecastModels = () => api.get('/forecast/models')

// ==================================================
// Anomaly Detection API
// ==================================================
export const detectAnomalies = (sessionId) => api.get(`/anomaly/detect/${sessionId}`)

// ==================================================
// Reports API
// ==================================================
export const getReportPreview = (sessionId) => api.get(`/reports/preview/${sessionId}`)
export const downloadExcelReport = (sessionId) =>
  api.get(`/reports/download/excel/${sessionId}`, { responseType: 'blob' })
export const downloadPdfReport = (sessionId) =>
  api.get(`/reports/download/pdf/${sessionId}`, { responseType: 'blob' })

// ==================================================
// Health Check
// ==================================================
export const checkHealth = () => api.get('/health')

export default api
