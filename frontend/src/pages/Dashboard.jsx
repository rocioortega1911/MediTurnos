
import { useEffect, useState } from 'react'

import {
  HeartPulse,
  LayoutDashboard,
  CalendarDays,
  Users,
  Stethoscope,
  ClipboardList,
  ChartColumn,
  LogOut,
  Bell,
  Clock,
  CalendarCheck,
  Plus,
} from 'lucide-react'

import api from '../services/api'
import Pacientes from './Pacientes'
import Medicos from './Medicos'
import Turnos from './Turnos'
import Especialidades from './Especialidades'
import Reportes from './Reportes'
import '../App.css'

function Dashboard({ onLogout, usuario }) {
  const [seccion, setSeccion] = useState('Inicio')

  const [pacientes, setPacientes] = useState([])
  const [medicos, setMedicos] = useState([])
  const [especialidades, setEspecialidades] = useState([])
  const [turnos, setTurnos] = useState([])
  const [cargando, setCargando] = useState(true)

  const rol = usuario?.rol

  const nombresRoles = {
    administrador: 'Administrador',
    recepcionista: 'Recepcionista',
    medico: 'Médico',
    paciente: 'Paciente',
  }

  useEffect(() => {
    const cargarDatos = async () => {
      setCargando(true)

      try {
        if (rol === 'administrador' || rol === 'recepcionista') {
          const [
            respuestaPacientes,
            respuestaMedicos,
            respuestaEspecialidades,
            respuestaTurnos,
          ] = await Promise.all([
            api.get('/pacientes/'),
            api.get('/medicos/'),
            api.get('/especialidades/'),
            api.get('/turnos/'),
          ])

          setPacientes(respuestaPacientes.data)
          setMedicos(respuestaMedicos.data)
          setEspecialidades(respuestaEspecialidades.data)
          setTurnos(respuestaTurnos.data)

        } else if (rol === 'medico') {
          const [
            respuestaPacientes,
            respuestaMedicos,
            respuestaEspecialidades,
            respuestaTurnos,
          ] = await Promise.all([
            api.get('/pacientes/'),
            api.get('/medicos/'),
            api.get('/especialidades/'),
            api.get('/turnos/'),
          ])

          setPacientes(respuestaPacientes.data)
          setMedicos(respuestaMedicos.data)
          setEspecialidades(respuestaEspecialidades.data)
          setTurnos(respuestaTurnos.data)

        } else if (rol === 'paciente') {
          const [
            respuestaPacientes,
            respuestaMedicos,
            respuestaEspecialidades,
            respuestaTurnos,
          ] = await Promise.all([
            api.get('/pacientes/'),
            api.get('/medicos/'),
            api.get('/especialidades/'),
            api.get('/turnos/'),
          ])

          setPacientes(respuestaPacientes.data)
          setMedicos(respuestaMedicos.data)
          setEspecialidades(respuestaEspecialidades.data)
          setTurnos(respuestaTurnos.data)
        }

      } catch (error) {
        console.error('Error al cargar los datos:', error)
      } finally {
        setCargando(false)
      }
    }

    if (rol) {
      cargarDatos()
    }
  }, [rol])

  const fechaActual = () => {
    const fecha = new Date()
    const anio = fecha.getFullYear()
    const mes = String(fecha.getMonth() + 1).padStart(2, '0')
    const dia = String(fecha.getDate()).padStart(2, '0')

    return `${anio}-${mes}-${dia}`
  }

  const formatearFecha = (fechaHora) => {
    const fecha = String(fechaHora).slice(0, 10)
    const [anio, mes, dia] = fecha.split('-')

    return `${dia}/${mes}/${anio}`
  }

  const turnosHoy = turnos.filter(
    (turno) => String(turno.fecha_hora).slice(0, 10) === fechaActual()
  )

  // Médico y paciente ven todos sus turnos.
  // Administrador y recepcionista ven los turnos del día.
  const turnosDelDia = [
    ...(rol === 'paciente' || rol === 'medico' ? turnos : turnosHoy)
  ]
    .sort((a, b) =>
      String(a.fecha_hora).localeCompare(String(b.fecha_hora))
    )
    .map((turno) => {
      const paciente = pacientes.find(
        (p) => p.id === turno.paciente_id
      )

      const medico = medicos.find(
        (m) => m.id === turno.medico_id
      )

      const especialidad = especialidades.find(
        (e) => e.id === medico?.especialidad_id
      )

      const estados = {
        pendiente: 'Pendiente',
        confirmado: 'Confirmado',
        cancelado: 'Cancelado',
        atendido: 'Atendido',
      }

      return {
        id: turno.id,
        date: formatearFecha(turno.fecha_hora),
        time: String(turno.fecha_hora).slice(11, 16),
        patient: paciente
          ? `${paciente.nombre} ${paciente.apellido}`
          : 'Paciente',
        doctor: medico
          ? `${medico.nombre} ${medico.apellido}`
          : 'Médico asignado',
        specialty: especialidad?.nombre || 'Sin especialidad',
        status: estados[turno.estado] || turno.estado,
      }
    })

  const menuPorRol = {
    administrador: [
      { label: 'Inicio', icon: LayoutDashboard },
      { label: 'Turnos', icon: CalendarDays },
      { label: 'Pacientes', icon: Users },
      { label: 'Médicos', icon: Stethoscope },
      { label: 'Especialidades', icon: ClipboardList },
      { label: 'Reportes', icon: ChartColumn },
    ],

    recepcionista: [
      { label: 'Inicio', icon: LayoutDashboard },
      { label: 'Turnos', icon: CalendarDays },
      { label: 'Pacientes', icon: Users },
      { label: 'Médicos', icon: Stethoscope },
      { label: 'Reportes', icon: ChartColumn },
    ],

    medico: [
      { label: 'Inicio', icon: LayoutDashboard },
    ],

    paciente: [
      { label: 'Inicio', icon: LayoutDashboard },
    ],
  }

  const menuItems = menuPorRol[rol] || []

  const statistics = [
    {
      title:
        rol === 'paciente'
          ? 'Mis turnos'
          : rol === 'medico'
            ? 'Mis próximos turnos'
            : 'Turnos de hoy',
      value:
        rol === 'paciente' || rol === 'medico'
          ? turnos.length
          : turnosHoy.length,
      detail: 'Turnos registrados',
      icon: CalendarCheck,
      color: 'blue',
    },
    {
      title: 'Pacientes',
      value: pacientes.length,
      detail: 'Pacientes registrados',
      icon: Users,
      color: 'green',
    },
    {
      title: 'Médicos',
      value: medicos.filter((medico) => medico.activo).length,
      detail: 'Profesionales activos',
      icon: Stethoscope,
      color: 'purple',
    },
    {
      title: 'Especialidades',
      value: especialidades.length,
      detail: 'Áreas disponibles',
      icon: ClipboardList,
      color: 'orange',
    },
  ]

  if (seccion === 'Pacientes' && ['administrador', 'recepcionista'].includes(rol)) {
    return <Pacientes onVolver={() => setSeccion('Inicio')} />
  }

  if (seccion === 'Médicos' && ['administrador', 'recepcionista'].includes(rol)) {
    return <Medicos onVolver={() => setSeccion('Inicio')} />
  }

  if (seccion === 'Turnos' && ['administrador', 'recepcionista'].includes(rol)) {
    return <Turnos onVolver={() => setSeccion('Inicio')} />
  }

  if (seccion === 'Especialidades' && rol === 'administrador') {
    return <Especialidades onVolver={() => setSeccion('Inicio')} />
  }

  if (seccion === 'Reportes' && ['administrador', 'recepcionista'].includes(rol)) {
    return <Reportes onVolver={() => setSeccion('Inicio')} />
  }

  return (
    <div className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <div className="dashboard-brand">
          <div className="dashboard-brand-icon">
            <HeartPulse size={26} />
          </div>
          <span>Medi<span>Turnos</span></span>
        </div>

        <div className="sidebar-section-title">
          MENÚ PRINCIPAL
        </div>

        <nav className="sidebar-navigation">
          {menuItems.map((item) => {
            const Icon = item.icon

            return (
              <button
                type="button"
                key={item.label}
                onClick={() => setSeccion(item.label)}
                className={`sidebar-link ${
                  seccion === item.label ? 'active' : ''
                }`}
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="sidebar-bottom">
          <button
            className="sidebar-link logout-button"
            onClick={onLogout}
          >
            <LogOut size={19} />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <h1>Panel principal</h1>
            <p>Bienvenido/a a MediTurnos</p>
          </div>

          <div className="header-actions">
            <button
              className="notification-button"
              aria-label="Notificaciones"
            >
              <Bell size={20} />
              <span></span>
            </button>

            <div className="user-profile">
              <div className="user-avatar">
                {(usuario?.username || 'U').substring(0, 2).toUpperCase()}
              </div>

              <div>
                <strong>{usuario?.username || 'Usuario'}</strong>
                <small>{nombresRoles[rol] || 'Usuario'}</small>
              </div>
            </div>
          </div>
        </header>

        <section className="dashboard-welcome">
          <div>
            <span>GESTIÓN MÉDICA INTEGRAL</span>
            <h2>¡Hola! Bienvenido a MediTurnos</h2>
            <p>
              Desde aquí podés consultar la información correspondiente
              a tu cuenta.
            </p>
          </div>

          <div className="welcome-icon">
            <HeartPulse size={65} />
          </div>
        </section>

        <section className="statistics-grid">
          {statistics
            .filter((stat) => {
              if (rol === 'paciente') {
                return stat.title === 'Mis turnos'
              }

              if (rol === 'medico') {
                return ['Mis próximos turnos', 'Pacientes'].includes(stat.title)
              }

              return true
            })
            .map((stat) => {
              const Icon = stat.icon

              return (
                <article className="stat-card" key={stat.title}>
                  <div className={`stat-icon ${stat.color}`}>
                    <Icon size={23} />
                  </div>
                  <p>{stat.title}</p>
                  <h2>{cargando ? '...' : stat.value}</h2>
                  <span className="stat-detail">{stat.detail}</span>
                </article>
              )
            })}
        </section>

        <section className="appointments-section">
          <div className="section-heading">
            <div>
              <h2>
                {rol === 'paciente'
                  ? 'Mis turnos'
                  : rol === 'medico'
                    ? 'Mis próximos turnos'
                    : 'Turnos del día'}
              </h2>

              <p>
                {rol === 'paciente'
                  ? 'Consulta todos tus turnos registrados'
                  : rol === 'medico'
                    ? 'Consulta todos los turnos asignados a tu cuenta'
                    : 'Resumen de los turnos programados para hoy'}
              </p>
            </div>

            {['administrador', 'recepcionista'].includes(rol) && (
              <button
                className="new-appointment-button"
                onClick={() => setSeccion('Turnos')}
              >
                <Plus size={18} />
                Nuevo turno
              </button>
            )}
          </div>

          <div className="appointments-table-container">
            <table className="appointments-table">
              <thead>
                <tr>
                  <th>FECHA</th>
                  <th>HORARIO</th>
                  {rol !== 'paciente' && <th>PACIENTE</th>}
                  {rol !== 'medico' && <th>MÉDICO</th>}
                  <th>ESPECIALIDAD</th>
                  <th>ESTADO</th>
                </tr>
              </thead>

              <tbody>
                {cargando ? (
                  <tr>
                    <td colSpan={rol === 'administrador' || rol === 'recepcionista' ? 6 : 5}>
                      Cargando turnos...
                    </td>
                  </tr>
                ) : turnosDelDia.length === 0 ? (
                  <tr>
                    <td colSpan={rol === 'administrador' || rol === 'recepcionista' ? 6 : 5}>
                      {rol === 'medico' || rol === 'paciente'
                        ? 'No tenés turnos registrados.'
                        : 'No hay turnos registrados para hoy.'}
                    </td>
                  </tr>
                ) : (
                  turnosDelDia.map((appointment) => (
                    <tr key={appointment.id}>
                      <td>{appointment.date}</td>

                      <td>
                        <span className="appointment-time">
                          <Clock size={15} />
                          {appointment.time}
                        </span>
                      </td>

                      {rol !== 'paciente' && (
                        <td>{appointment.patient}</td>
                      )}

                      {rol !== 'medico' && (
                        <td>{appointment.doctor}</td>
                      )}

                      <td>{appointment.specialty}</td>

                      <td>
                        <span
                          className={`appointment-status ${
                            appointment.status === 'Confirmado'
                              ? 'confirmed'
                              : 'pending'
                          }`}
                        >
                          {appointment.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <footer className="dashboard-footer">
          © 2026 MediTurnos · Sistema de gestión médica
        </footer>
      </main>
    </div>
  )
}

export default Dashboard
