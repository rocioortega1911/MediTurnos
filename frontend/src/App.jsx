import { useEffect, useState } from 'react'
import Login from './Login'
import Dashboard from './pages/Dashboard'
import api from './services/api'

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [usuario, setUsuario] = useState(null)
  const [loading, setLoading] = useState(true)

  const cargarUsuario = async () => {
    const respuesta = await api.get('/auth/me')
    setUsuario(respuesta.data)
    setIsLoggedIn(true)
  }

  useEffect(() => {
    const verificarSesion = async () => {
      const token = localStorage.getItem('token')

      if (!token) {
        setLoading(false)
        return
      }

      try {
        await cargarUsuario()
      } catch (error) {
        localStorage.removeItem('token')
        localStorage.removeItem('rol')
        localStorage.removeItem('username')
        setUsuario(null)
        setIsLoggedIn(false)
      } finally {
        setLoading(false)
      }
    }

    verificarSesion()
  }, [])

  const iniciarSesion = async () => {
    try {
      await cargarUsuario()
    } catch (error) {
      setUsuario(null)
      setIsLoggedIn(false)
    }
  }

  const cerrarSesion = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('rol')
    localStorage.removeItem('username')
    setUsuario(null)
    setIsLoggedIn(false)
  }

  if (loading) {
    return <div className="text-center p-5">Verificando sesión...</div>
  }

  return isLoggedIn ? (
    <Dashboard usuario={usuario} onLogout={cerrarSesion} />
  ) : (
    <Login onLogin={iniciarSesion} />
  )
}

export default App
