import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { getCurrentUser, login as loginRequest, register as registerRequest } from '@/services/api'

const AuthContext = createContext(null)
const TOKEN_KEY = 'finsight-access-token'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [sessionError, setSessionError] = useState('')

  useEffect(() => {
    if (!sessionStorage.getItem(TOKEN_KEY)) {
      setIsLoading(false)
      return
    }

    getCurrentUser()
      .then(({ data }) => setUser(data))
      .catch((error) => {
        if (error.status === 401 || error.status === 403) {
          sessionStorage.removeItem(TOKEN_KEY)
          return
        }
        setSessionError(error.message || 'Unable to verify your session.')
      })
      .finally(() => setIsLoading(false))
  }, [])

  const saveSession = useCallback((data) => {
    sessionStorage.setItem(TOKEN_KEY, data.access_token)
    setSessionError('')
    setUser(data.user)
  }, [])

  const login = useCallback(async (email, password) => {
    const { data } = await loginRequest({ email, password })
    saveSession(data)
  }, [saveSession])

  const register = useCallback(async (fullName, email, password) => {
    const { data } = await registerRequest({ full_name: fullName, email, password })
    saveSession(data)
  }, [saveSession])

  const signOut = useCallback(() => {
    sessionStorage.removeItem(TOKEN_KEY)
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, isLoading, sessionError, login, register, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
