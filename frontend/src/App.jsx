import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { ThemeProvider } from '@/context/ThemeContext'
import { DataProvider } from '@/context/DataContext'
import AppLayout from '@/components/layout/AppLayout'
import LandingPage from '@/pages/LandingPage'
import DashboardPage from '@/pages/DashboardPage'
import AnalysisPage from '@/pages/AnalysisPage'
import AIAnalystPage from '@/pages/AIAnalystPage'
import ForecastingPage from '@/pages/ForecastingPage'
import AnomalyPage from '@/pages/AnomalyPage'
import ReportsPage from '@/pages/ReportsPage'
import UploadPage from '@/pages/UploadPage'
import SettingsPage from '@/pages/SettingsPage'

export default function App() {
  return (
    <ThemeProvider>
      <DataProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/analysis" element={<AnalysisPage />} />
              <Route path="/ai-analyst" element={<AIAnalystPage />} />
              <Route path="/forecasting" element={<ForecastingPage />} />
              <Route path="/anomaly" element={<AnomalyPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/upload" element={<UploadPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: 'var(--bg-card)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border)',
              },
            }}
          />
        </BrowserRouter>
      </DataProvider>
    </ThemeProvider>
  )
}
