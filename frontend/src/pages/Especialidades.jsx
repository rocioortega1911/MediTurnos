
import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  Plus,
  Search,
  Pencil,
  Trash2,
  ClipboardList,
  X
} from 'lucide-react'

import api from '../services/api'
import '../App.css'

function Especialidades({ onVolver }) {
  const [especialidades, setEspecialidades] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [especialidadEditando, setEspecialidadEditando] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  const formularioInicial = {
    nombre: '',
    descripcion: ''
  }

  const [formulario, setFormulario] = useState(formularioInicial)

  const cargarEspecialidades = async () => {
    try {
      setCargando(true)
      const respuesta = await api.get('/especialidades/')
      setEspecialidades(respuesta.data)
      setError('')
    } catch (err) {
      console.error(err)
      setError('No se pudieron cargar las especialidades.')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarEspecialidades()
  }, [])

  const especialidadesFiltradas = especialidades.filter((especialidad) => {
    const texto = busqueda.toLowerCase()

    return (
      especialidad.nombre.toLowerCase().includes(texto) ||
      (especialidad.descripcion || '').toLowerCase().includes(texto)
    )
  })

  const abrirNuevo = () => {
    setEspecialidadEditando(null)
    setFormulario(formularioInicial)
    setError('')
    setMensaje('')
    setMostrarFormulario(true)
  }

  const abrirEdicion = (especialidad) => {
    setEspecialidadEditando(especialidad)
    setFormulario({
      nombre: especialidad.nombre || '',
      descripcion: especialidad.descripcion || ''
    })
    setError('')
    setMensaje('')
    setMostrarFormulario(true)
  }

  const manejarCambio = (e) => {
    setFormulario({
      ...formulario,
      [e.target.name]: e.target.value
    })
  }

  const guardarEspecialidad = async (e) => {
    e.preventDefault()
    setError('')
    setMensaje('')

    const nombre = formulario.nombre.trim()
    const descripcion = formulario.descripcion.trim()

    if (!nombre) {
      setError('El nombre de la especialidad es obligatorio.')
      return
    }

    if (nombre.length > 100) {
      setError('El nombre no puede superar los 100 caracteres.')
      return
    }

    if (descripcion.length > 255) {
      setError('La descripción no puede superar los 255 caracteres.')
      return
    }

    const datos = {
      nombre,
      descripcion: descripcion || null
    }

    try {
      if (especialidadEditando) {
        await api.put(
          `/especialidades/${especialidadEditando.id}`,
          datos
        )
        setMensaje('Especialidad actualizada correctamente.')
      } else {
        await api.post('/especialidades/', datos)
        setMensaje('Especialidad registrada correctamente.')
      }

      setMostrarFormulario(false)
      setEspecialidadEditando(null)
      setFormulario(formularioInicial)

      await cargarEspecialidades()
    } catch (err) {
      console.error(err)

      const detalle = err.response?.data?.detail

      setError(
        Array.isArray(detalle)
          ? detalle.map((item) => item.msg).join(', ')
          : detalle || 'No se pudo guardar la especialidad.'
      )
    }
  }

  const eliminarEspecialidad = async (especialidad) => {
    const confirmar = window.confirm(
      `¿Querés eliminar la especialidad ${especialidad.nombre}?`
    )

    if (!confirmar) return

    try {
      await api.delete(`/especialidades/${especialidad.id}`)
      setMensaje('Especialidad eliminada correctamente.')
      setError('')
      await cargarEspecialidades()
    } catch (err) {
      console.error(err)

      setError(
        err.response?.data?.detail ||
        'No se pudo eliminar la especialidad.'
      )
      setMensaje('')
    }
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
              <ClipboardList size={27} />
            </div>
            <div>
              <h1>Especialidades</h1>
              <p>Administración de especialidades médicas</p>
            </div>
          </div>
        </div>

        <button className="patients-add-button" onClick={abrirNuevo}>
          <Plus size={19} />
          Nueva especialidad
        </button>
      </header>

      <section className="patients-summary">
        <div>
          <span>Total de especialidades</span>
          <h2>{especialidades.length}</h2>
          <small>Especialidades registradas en MediTurnos</small>
        </div>
        <ClipboardList size={42} />
      </section>

      {mensaje && <div className="patients-success">{mensaje}</div>}
      {error && <div className="patients-error">{error}</div>}

      <section className="patients-list-card">
        <div className="patients-list-heading">
          <div>
            <h2>Listado de especialidades</h2>
            <p>Consultá y administrá las especialidades médicas</p>
          </div>

          <div className="patients-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Buscar especialidad..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
        </div>

        <div className="patients-table-wrapper">
          <table className="patients-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>ESPECIALIDAD</th>
                <th>DESCRIPCIÓN</th>
                <th>ACCIONES</th>
              </tr>
            </thead>

            <tbody>
              {cargando ? (
                <tr>
                  <td colSpan="4">Cargando especialidades...</td>
                </tr>
              ) : especialidadesFiltradas.length === 0 ? (
                <tr>
                  <td colSpan="4">
                    No se encontraron especialidades.
                  </td>
                </tr>
              ) : (
                especialidadesFiltradas.map((especialidad) => (
                  <tr key={especialidad.id}>
                    <td>{especialidad.id}</td>
                    <td>
                      <strong>{especialidad.nombre}</strong>
                    </td>
                    <td>{especialidad.descripcion || '-'}</td>
                    <td>
                      <div className="patients-actions">
                        <button
                          title="Editar"
                          onClick={() => abrirEdicion(especialidad)}
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          title="Eliminar"
                          onClick={() => eliminarEspecialidad(especialidad)}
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
                  {especialidadEditando
                    ? 'Editar especialidad'
                    : 'Nueva especialidad'}
                </h2>
                <p>Completá los datos de la especialidad</p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMostrarFormulario(false)
                  setError('')
                }}
                aria-label="Cerrar formulario"
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={guardarEspecialidad}>
              <div className="patients-form-grid">
                <label className="patients-full-width">
                  Nombre de la especialidad *
                  <input
                    name="nombre"
                    value={formulario.nombre}
                    onChange={manejarCambio}
                    maxLength={100}
                    placeholder="Ej.: Cardiología"
                    required
                  />
                </label>

                <label className="patients-full-width">
                  Descripción
                  <textarea
                    name="descripcion"
                    value={formulario.descripcion}
                    onChange={manejarCambio}
                    maxLength={255}
                    rows="3"
                    placeholder="Descripción de la especialidad"
                  />
                  <small>
                    {formulario.descripcion.length}/255 caracteres
                  </small>
                </label>
              </div>

              {error && <div className="patients-error">{error}</div>}

              <div className="patients-form-actions">
                <button
                  type="button"
                  className="patients-cancel-button"
                  onClick={() => {
                    setMostrarFormulario(false)
                    setError('')
                  }}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="patients-save-button"
                >
                  {especialidadEditando
                    ? 'Guardar cambios'
                    : 'Registrar especialidad'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Especialidades
