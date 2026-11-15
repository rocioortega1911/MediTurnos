
import { useEffect, useState } from 'react'
import {
  Stethoscope,
  Search,
  Plus,
  Pencil,
  Trash2,
  ArrowLeft,
  X,
} from 'lucide-react'

import api from '../services/api'
import '../App.css'

function Medicos({ onVolver }) {
  const [medicos, setMedicos] = useState([])
  const [especialidades, setEspecialidades] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [medicoEditando, setMedicoEditando] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  const formularioInicial = {
    usuario_id: null,
    especialidad_id: '',
    matricula: '',
    nombre: '',
    apellido: '',
    telefono: '',
    email: '',
    activo: true,
  }

  const [formulario, setFormulario] = useState(formularioInicial)

  const cargarDatos = async () => {
    try {
      setCargando(true)

      const [respuestaMedicos, respuestaEspecialidades] =
        await Promise.all([
          api.get('/medicos/'),
          api.get('/especialidades/'),
        ])

      setMedicos(respuestaMedicos.data)
      setEspecialidades(respuestaEspecialidades.data)
      setError('')
    } catch (err) {
      console.error(err)
      setError('No se pudieron cargar los médicos.')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarDatos()
  }, [])

  const medicosFiltrados = medicos.filter((medico) => {
    const texto = busqueda.toLowerCase()

    return (
      `${medico.nombre} ${medico.apellido}`.toLowerCase().includes(texto) ||
      String(medico.matricula).toLowerCase().includes(texto)
    )
  })

  const abrirNuevo = () => {
    setMedicoEditando(null)
    setFormulario(formularioInicial)
    setError('')
    setMensaje('')
    setMostrarFormulario(true)
  }

  const abrirEdicion = (medico) => {
    setMedicoEditando(medico)

    setFormulario({
      usuario_id: medico.usuario_id ?? null,
      especialidad_id: medico.especialidad_id,
      matricula: medico.matricula || '',
      nombre: medico.nombre || '',
      apellido: medico.apellido || '',
      telefono: medico.telefono || '',
      email: medico.email || '',
      activo: medico.activo,
    })

    setError('')
    setMensaje('')
    setMostrarFormulario(true)
  }

  const manejarCambio = (e) => {
    const { name, value } = e.target

    setFormulario({
      ...formulario,
      [name]: name === 'especialidad_id' ? Number(value) : value,
    })
  }

  const guardarMedico = async (e) => {
    e.preventDefault()
    setError('')
    setMensaje('')

    const nombre = formulario.nombre.trim()
    const apellido = formulario.apellido.trim()
    const matricula = formulario.matricula.trim()

    if (!nombre) {
      setError('El nombre no puede estar vacío.')
      return
    }

    if (!apellido) {
      setError('El apellido no puede estar vacío.')
      return
    }

    if (!matricula) {
      setError('La matrícula no puede estar vacía.')
      return
    }

    if (matricula.length > 30) {
      setError('La matrícula no puede superar los 30 caracteres.')
      return
    }

    if (!formulario.especialidad_id ||
        !especialidades.some((e) => e.id === Number(formulario.especialidad_id))) {
      setError('Seleccioná una especialidad válida.')
      return
    }

    const datos = {
      ...formulario,
      nombre,
      apellido,
      matricula,
      especialidad_id: Number(formulario.especialidad_id),
      activo: Boolean(formulario.activo),
    }

    try {
      if (medicoEditando) {
        await api.put(`/medicos/${medicoEditando.id}`, datos)
        setMensaje('Médico actualizado correctamente.')
      } else {
        await api.post('/medicos/', datos)
        setMensaje('Médico registrado correctamente.')
      }

      setMostrarFormulario(false)
      setFormulario(formularioInicial)
      setMedicoEditando(null)

      await cargarDatos()
    } catch (err) {
      console.error(err)

      const detalle = err.response?.data?.detail

      setError(
        Array.isArray(detalle)
          ? detalle.map((item) => item.msg).join(', ')
          : detalle || 'No se pudo guardar el médico. Revisá los datos.'
      )
    }
  }

  const eliminarMedico = async (medico) => {
    const confirmar = window.confirm(
      `¿Seguro que querés eliminar a ${medico.nombre} ${medico.apellido}?`
    )

    if (!confirmar) return

    try {
      await api.delete(`/medicos/${medico.id}`)
      setMensaje('Médico eliminado correctamente.')
      setError('')
      await cargarDatos()
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'No se pudo eliminar el médico.'
      )
      setMensaje('')
    }
  }

  const obtenerEspecialidad = (id) => {
    const especialidad = especialidades.find((e) => e.id === id)
    return especialidad?.nombre || 'Sin especialidad'
  }

  return (
    <div className="patients-page">
      <header className="patients-header">
        <div>
          <button className="patients-back" onClick={onVolver}>
            <ArrowLeft size={18} />
            Volver al panel
          </button>

          <div className="patients-title">
            <div className="patients-title-icon">
              <Stethoscope size={27} />
            </div>

            <div>
              <h1>Médicos</h1>
              <p>Administración de profesionales médicos</p>
            </div>
          </div>
        </div>

        <button className="patients-add-button" onClick={abrirNuevo}>
          <Plus size={19} />
          Nuevo médico
        </button>
      </header>

      <section className="patients-summary">
        <div>
          <span>Total de médicos activos</span>
          <h2>
            {medicos.filter((medico) => medico.activo).length}
          </h2>
          <small>Profesionales registrados en MediTurnos</small>
        </div>

        <Stethoscope size={42} />
      </section>

      {mensaje && (
        <div className="patients-success">{mensaje}</div>
      )}

      {error && (
        <div className="patients-error">{error}</div>
      )}

      <section className="patients-list-card">
        <div className="patients-list-heading">
          <div>
            <h2>Listado de médicos</h2>
            <p>Consultá y administrá los profesionales</p>
          </div>

          <div className="patients-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Buscar por nombre o matrícula..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
        </div>

        <div className="patients-table-wrapper">
          <table className="patients-table">
            <thead>
              <tr>
                <th>MATRÍCULA</th>
                <th>MÉDICO</th>
                <th>ESPECIALIDAD</th>
                <th>TELÉFONO</th>
                <th>ESTADO</th>
                <th>ACCIONES</th>
              </tr>
            </thead>

            <tbody>
              {cargando ? (
                <tr>
                  <td colSpan="6">Cargando médicos...</td>
                </tr>
              ) : medicosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan="6">No se encontraron médicos.</td>
                </tr>
              ) : (
                medicosFiltrados.map((medico) => (
                  <tr key={medico.id}>
                    <td>{medico.matricula}</td>

                    <td>
                      <strong>
                        {medico.nombre} {medico.apellido}
                      </strong>
                    </td>

                    <td>
                      {obtenerEspecialidad(medico.especialidad_id)}
                    </td>

                    <td>{medico.telefono || '-'}</td>

                    <td>
                      <span
                        className={`appointment-status ${
                          medico.activo ? 'confirmed' : 'pending'
                        }`}
                      >
                        {medico.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>

                    <td>
                      <div className="patients-actions">
                        <button
                          title="Editar"
                          onClick={() => abrirEdicion(medico)}
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          title="Eliminar"
                          onClick={() => eliminarMedico(medico)}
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
      </section>

      {mostrarFormulario && (
        <div className="patients-modal-overlay">
          <div className="patients-modal">
            <div className="patients-modal-heading">
              <div>
                <h2>
                  {medicoEditando ? 'Editar médico' : 'Nuevo médico'}
                </h2>
                <p>Completá los datos del profesional</p>
              </div>

              <button
                type="button"
                onClick={() => setMostrarFormulario(false)}
                aria-label="Cerrar formulario"
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={guardarMedico}>
              <div className="patients-form-grid">
                <label>
                  Nombre *
                  <input
                    name="nombre"
                    value={formulario.nombre}
                    onChange={manejarCambio}
                    maxLength={80}
                    required
                  />
                </label>

                <label>
                  Apellido *
                  <input
                    name="apellido"
                    value={formulario.apellido}
                    onChange={manejarCambio}
                    maxLength={80}
                    required
                  />
                </label>

                <label>
                  Matrícula *
                  <input
                    name="matricula"
                    value={formulario.matricula}
                    onChange={manejarCambio}
                    maxLength={30}
                    required
                  />
                </label>

                <label>
                  Especialidad *
                  <select
                    name="especialidad_id"
                    value={formulario.especialidad_id}
                    onChange={manejarCambio}
                    required
                  >
                    <option value="">Seleccionar especialidad</option>

                    {especialidades.map((especialidad) => (
                      <option
                        key={especialidad.id}
                        value={especialidad.id}
                      >
                        {especialidad.nombre}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Teléfono
                  <input
                    name="telefono"
                    value={formulario.telefono}
                    onChange={manejarCambio}
                    maxLength={25}
                  />
                </label>

                <label>
                  Correo electrónico
                  <input
                    type="email"
                    name="email"
                    value={formulario.email}
                    onChange={manejarCambio}
                    maxLength={100}
                  />
                </label>

                <label className="patients-full-width">
                  Estado del profesional
                  <select
                    name="activo"
                    value={formulario.activo ? 'true' : 'false'}
                    onChange={(e) =>
                      setFormulario({
                        ...formulario,
                        activo: e.target.value === 'true',
                      })
                    }
                  >
                    <option value="true">Activo</option>
                    <option value="false">Inactivo</option>
                  </select>
                </label>
              </div>

              {error && (
                <div className="patients-error">{error}</div>
              )}

              <div className="patients-form-actions">
                <button
                  type="button"
                  className="patients-cancel-button"
                  onClick={() => setMostrarFormulario(false)}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="patients-save-button"
                >
                  {medicoEditando
                    ? 'Guardar cambios'
                    : 'Registrar médico'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Medicos
