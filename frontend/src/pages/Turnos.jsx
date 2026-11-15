
import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  Plus,
  Search,
  Pencil,
  Trash2,
  CalendarDays
} from 'lucide-react'

import api from '../services/api'
import '../App.css'

function Turnos({ onVolver }) {
  const [turnos, setTurnos] = useState([])
  const [pacientes, setPacientes] = useState([])
  const [medicos, setMedicos] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [turnoEditando, setTurnoEditando] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  const estadosPermitidos = [
    'pendiente',
    'confirmado',
    'cancelado',
    'atendido'
  ]

  const formularioInicial = {
    paciente_id: '',
    medico_id: '',
    fecha_hora: '',
    motivo: '',
    estado: 'pendiente'
  }

  const [form, setForm] = useState(formularioInicial)

  // Fecha y hora actual en formato YYYY-MM-DDTHH:mm
  const ahora = new Date()
  ahora.setMinutes(ahora.getMinutes() - ahora.getTimezoneOffset())
  const fechaHoraMinima = ahora.toISOString().slice(0, 16)

  const cargarDatos = async () => {
    try {
      setCargando(true)
      setError('')

      const [resTurnos, resPacientes, resMedicos] = await Promise.all([
        api.get('/turnos/'),
        api.get('/pacientes/'),
        api.get('/medicos/')
      ])

      setTurnos(resTurnos.data)
      setPacientes(resPacientes.data)
      setMedicos(resMedicos.data)
    } catch (err) {
      console.error(err)
      setError(
        'No se pudieron cargar los turnos. Verificá tu sesión e intentá nuevamente.'
      )
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarDatos()
  }, [])

  const obtenerPaciente = (id) => {
    const paciente = pacientes.find((p) => p.id === Number(id))
    return paciente
      ? `${paciente.nombre} ${paciente.apellido}`
      : `Paciente #${id}`
  }

  const obtenerMedico = (id) => {
    const medico = medicos.find((m) => m.id === Number(id))
    return medico
      ? `Dr./Dra. ${medico.nombre} ${medico.apellido}`
      : `Médico #${id}`
  }

  const cambiarCampo = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    })
  }

  const abrirNuevo = () => {
    setTurnoEditando(null)
    setForm(formularioInicial)
    setError('')
    setMensaje('')
    setMostrarFormulario(true)
  }

  const abrirEdicion = (turno) => {
    setTurnoEditando(turno)

    setForm({
      paciente_id: String(turno.paciente_id),
      medico_id: String(turno.medico_id),
      fecha_hora: turno.fecha_hora?.slice(0, 16) || '',
      motivo: turno.motivo || '',
      estado: turno.estado || 'pendiente'
    })

    setError('')
    setMensaje('')
    setMostrarFormulario(true)
  }

  const guardarTurno = async (e) => {
    e.preventDefault()
    setError('')
    setMensaje('')

    // Validar paciente
    if (
      !form.paciente_id ||
      !pacientes.some((p) => p.id === Number(form.paciente_id))
    ) {
      setError('Seleccioná un paciente válido.')
      return
    }

    // Validar médico
    if (
      !form.medico_id ||
      !medicos.some((m) => m.id === Number(form.medico_id))
    ) {
      setError('Seleccioná un médico válido.')
      return
    }

    // Validar fecha y hora
    if (!form.fecha_hora) {
      setError('La fecha y hora son obligatorias.')
      return
    }

    if (form.fecha_hora < fechaHoraMinima) {
      setError('No podés registrar un turno en una fecha u hora pasada.')
      return
    }

    // Validar motivo
    const motivo = form.motivo.trim()

    if (!motivo) {
      setError('El motivo de consulta es obligatorio.')
      return
    }

    if (motivo.length > 255) {
      setError('El motivo no puede superar los 255 caracteres.')
      return
    }

    // Validar estado
    if (!estadosPermitidos.includes(form.estado)) {
      setError('Seleccioná un estado válido para el turno.')
      return
    }

    const datos = {
      paciente_id: Number(form.paciente_id),
      medico_id: Number(form.medico_id),
      fecha_hora: form.fecha_hora,
      motivo,
      estado: form.estado
    }

    try {
      if (turnoEditando) {
        await api.put(`/turnos/${turnoEditando.id}`, datos)
        setMensaje('Turno actualizado correctamente.')
      } else {
        await api.post('/turnos/', datos)
        setMensaje('Turno registrado correctamente.')
      }

      setMostrarFormulario(false)
      setTurnoEditando(null)
      setForm(formularioInicial)

      await cargarDatos()
    } catch (err) {
      console.error(err)

      const detalle = err.response?.data?.detail

      setError(
        Array.isArray(detalle)
          ? detalle.map((item) => item.msg).join(', ')
          : detalle || 'No se pudo guardar el turno. Revisá los datos.'
      )
    }
  }

  const eliminarTurno = async (id) => {
    if (!window.confirm('¿Estás seguro de que querés eliminar este turno?')) {
      return
    }

    try {
      await api.delete(`/turnos/${id}`)
      setMensaje('Turno eliminado correctamente.')
      setError('')
      await cargarDatos()
    } catch (err) {
      console.error(err)
      setError(err.response?.data?.detail || 'No se pudo eliminar el turno.')
      setMensaje('')
    }
  }

  const turnosFiltrados = turnos.filter((turno) => {
    const paciente = obtenerPaciente(turno.paciente_id).toLowerCase()
    const medico = obtenerMedico(turno.medico_id).toLowerCase()
    const motivo = (turno.motivo || '').toLowerCase()
    const texto = busqueda.toLowerCase()

    return (
      paciente.includes(texto) ||
      medico.includes(texto) ||
      motivo.includes(texto) ||
      String(turno.id).includes(texto)
    )
  })

  const formatearFecha = (fecha) => {
    if (!fecha) return '-'

    return new Date(fecha).toLocaleString('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div className="patients-page">
      <div className="patients-header">
        <div>
          <button className="patients-back" onClick={onVolver}>
            <ArrowLeft size={17} /> Volver al inicio
          </button>

          <h1 className="patients-title">
            <CalendarDays size={27} /> Gestión de turnos
          </h1>

          <p>Administrá los turnos de atención de MediTurnos.</p>
        </div>

        <button className="patients-add-button" onClick={abrirNuevo}>
          <Plus size={18} /> Nuevo turno
        </button>
      </div>

      <div className="patients-summary">
        <div>
          <span>Total de turnos</span>
          <strong>{turnos.length}</strong>
        </div>
      </div>

      {mensaje && <div className="alert alert-success">{mensaje}</div>}
      {error && <div className="alert alert-danger">{error}</div>}

      <div className="patients-list-card">
        <div className="patients-list-header">
          <h2>Listado de turnos</h2>

          <div className="patients-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Buscar paciente, médico o motivo..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
        </div>

        {cargando ? (
          <p className="p-4">Cargando turnos...</p>
        ) : (
          <div className="table-responsive">
            <table className="patients-table">
              <thead>
                <tr>
                  <th>Fecha y hora</th>
                  <th>Paciente</th>
                  <th>Médico</th>
                  <th>Motivo</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {turnosFiltrados.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="text-center p-4">
                      No se encontraron turnos.
                    </td>
                  </tr>
                ) : (
                  turnosFiltrados.map((turno) => (
                    <tr key={turno.id}>
                      <td>{formatearFecha(turno.fecha_hora)}</td>
                      <td>{obtenerPaciente(turno.paciente_id)}</td>
                      <td>{obtenerMedico(turno.medico_id)}</td>
                      <td>{turno.motivo}</td>
                      <td>
                        <span className="appointment-status">
                          {turno.estado}
                        </span>
                      </td>
                      <td>
                        <div className="patients-actions">
                          <button
                            title="Editar"
                            onClick={() => abrirEdicion(turno)}
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            title="Eliminar"
                            onClick={() => eliminarTurno(turno.id)}
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {mostrarFormulario && (
        <div className="patients-modal-overlay">
          <div className="patients-modal">
            <h2>
              {turnoEditando ? 'Editar turno' : 'Registrar nuevo turno'}
            </h2>

            <form onSubmit={guardarTurno}>
              <div className="mb-3">
                <label className="form-label">Paciente *</label>
                <select
                  className="form-select"
                  name="paciente_id"
                  value={form.paciente_id}
                  onChange={cambiarCampo}
                  required
                >
                  <option value="">Seleccionar paciente</option>
                  {pacientes.map((paciente) => (
                    <option key={paciente.id} value={paciente.id}>
                      {paciente.nombre} {paciente.apellido}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mb-3">
                <label className="form-label">Médico *</label>
                <select
                  className="form-select"
                  name="medico_id"
                  value={form.medico_id}
                  onChange={cambiarCampo}
                  required
                >
                  <option value="">Seleccionar médico</option>
                  {medicos
                    .filter((medico) => medico.activo)
                    .map((medico) => (
                      <option key={medico.id} value={medico.id}>
                        {medico.nombre} {medico.apellido}
                      </option>
                    ))}
                </select>
              </div>

              <div className="mb-3">
                <label className="form-label">Fecha y hora *</label>
                <input
                  className="form-control"
                  type="datetime-local"
                  name="fecha_hora"
                  value={form.fecha_hora}
                  onChange={cambiarCampo}
                  min={fechaHoraMinima}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label">Motivo de consulta *</label>
                <textarea
                  className="form-control"
                  name="motivo"
                  value={form.motivo}
                  onChange={cambiarCampo}
                  placeholder="Ingresá el motivo de la consulta"
                  rows="3"
                  maxLength={255}
                  required
                />
                <small>{form.motivo.length}/255 caracteres</small>
              </div>

              <div className="mb-3">
                <label className="form-label">Estado *</label>
                <select
                  className="form-select"
                  name="estado"
                  value={form.estado}
                  onChange={cambiarCampo}
                  required
                >
                  <option value="pendiente">Pendiente</option>
                  <option value="confirmado">Confirmado</option>
                  <option value="cancelado">Cancelado</option>
                  <option value="atendido">Atendido</option>
                </select>
              </div>

              {error && <div className="alert alert-danger">{error}</div>}

              <div className="d-flex justify-content-end gap-2 mt-4">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setMostrarFormulario(false)
                    setError('')
                  }}
                >
                  Cancelar
                </button>

                <button type="submit" className="btn btn-primary">
                  {turnoEditando ? 'Guardar cambios' : 'Registrar turno'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Turnos
