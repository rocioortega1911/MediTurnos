import { useState } from 'react'
import {
  HeartPulse,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react'
import api from './services/api'
import './App.css'

function Login({ onLogin }) {
  const [showPassword, setShowPassword] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const formData = new URLSearchParams()
      formData.append('username', username)
      formData.append('password', password)

      const response = await api.post('/auth/login', formData, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      })

      localStorage.setItem('token', response.data.access_token)
      localStorage.setItem('rol', response.data.rol)
      localStorage.setItem('username', response.data.username)

      onLogin()
    } catch (err) {
      setError(
        err.response?.data?.detail || 'No se pudo iniciar sesión. Verificá tus datos.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="login-left">
          <div className="brand">
            <div className="brand-icon">
              <HeartPulse size={27} />
            </div>
            <span>Medi<span>Turnos</span></span>
          </div>

          <div className="login-content">
            <span className="welcome-tag">BIENVENIDO/A</span>
            <h1>Tu salud, nuestra prioridad.</h1>
            <p className="login-description">
              Ingresá a tu cuenta para gestionar turnos y acceder
              a toda la información de nuestro centro médico.
            </p>

            <form onSubmit={handleSubmit}>
              <label htmlFor="username">Usuario o correo electrónico</label>
              <div className="input-wrapper">
                <Mail size={19} />
                <input
                  id="username"
                  type="text"
                  placeholder="Ingresá tu usuario o correo"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
              </div>

              <label htmlFor="password">Contraseña</label>
              <div className="input-wrapper">
                <LockKeyhole size={19} />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Ingresá tu contraseña"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  className="password-toggle"
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Mostrar u ocultar contraseña"
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>

              {error && <p className="login-error">{error}</p>}

              <button className="login-button" type="submit" disabled={loading}>
                {loading ? 'Ingresando...' : 'Iniciar sesión'}
                {!loading && <ArrowRight size={19} />}
              </button>
            </form>

            <div className="secure-note">
              <ShieldCheck size={17} />
              <span>Acceso seguro y protegido</span>
            </div>
          </div>

          <p className="login-footer">
            © 2026 MediTurnos. Todos los derechos reservados.
          </p>
        </div>

        <div className="login-right">
          <img
            src="/clinic-medi-turnos.jfif"
            alt="Recepción de la clínica MediTurnos"
            className="clinic-background"
          />
        </div>
      </section>
    </main>
  )
}

export default Login
