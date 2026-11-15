import { useEffect, useState } from 'react'
import {
  Users,
  Search,
  Plus,
  Pencil,
  Trash2,
  ArrowLeft,
  X,
} from 'lucide-react'

import api from '../services/api'
import '../App.css'

function Pacientes({ onVolver }) {
  const [pacientes, setPacientes] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [pacienteEditando, setPacienteEditando] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  const formularioInicial = {
    dni: '',
    nombre: '',
    apellido: '',
    fecha_nacimiento: '',
    telefono: '',
    email: '',
    direccion: '',
  }

  const [formulario, setFormulario] = useState(formularioInicial)

  // Obtener la fecha actual en formato YYYY-MM-DD
  const fechaActual = new Date()
  fechaActual.setMinutes(
    fechaActual.getMinutes() - fechaActual.getTimezoneOffset()
  )
  const fechaMaxima = fechaActual.toISOString().slice(0, 10)

  const cargarPacientes = async () => {
    try {
      setCargando(true)
      const respuesta = await api.get('/pacientes/')
      setPacientes(respuesta.data)
      setError('')
    } catch (err) {
      setError('No se pudieron cargar los pacientes.')
      console.error(err)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarPacientes()
  }, [])

  const pacientesFiltrados = pacientes.filter((paciente) => {
    const texto = busqueda.toLowerCase()

    return (
      `${paciente.nombre} ${paciente.apellido}`
        .toLowerCase()
        .includes(texto) ||
      String(paciente.dni).includes(texto)
    )
  })

  const abrirNuevo = () => {
    setPacienteEditando(null)
    setFormulario(formularioInicial)
    setError('')
    setMensaje('')
    setMostrarFormulario(true)
  }

  const abrirEdicion = (paciente) => {
    setPacienteEditando(paciente)
    setFormulario({
      dni: paciente.dni || '',
      nombre: paciente.nombre || '',
      apellido: paciente.apellido || '',
      fecha_nacimiento: paciente.fecha_nacimiento || '',
      telefono: paciente.telefono || '',
      email: paciente.email || '',
      direccion: paciente.direccion || '',
    })
    setError('')
    setMensaje('')
    setMostrarFormulario(true)
  }

  const manejarCambio = (e) => {
    setFormulario({
      ...formulario,
      [e.target.name]: e.target.value,
    })
  }

  const guardarPaciente = async (e) => {
    e.preventDefault()
    setError('')
    setMensaje('')

    // Validar DNI
    const dni = formulario.dni.trim()

    if (!/^\d{7,15}$/.test(dni)) {
      setError('El DNI debe contener entre 7 y 15 números.')
      return
    }

    // Validar nombre
    const nombre = formulario.nombre.trim()

    if (!nombre) {
      setError('El nombre no puede estar vacío.')
      return
    }

    // Validar apellido
    const apellido = formulario.apellido.trim()

    if (!apellido) {
      setError('El apellido no puede estar vacío.')
      return
    }

    // Validar fecha de nacimiento
    if (formulario.fecha_nacimiento > fechaMaxima) {
      setError('La fecha de nacimiento no puede ser futura.')
      return
    }

    const datosPaciente = {
      ...formulario,
      dni,
      nombre,
      apellido,
    }

    try {
      if (pacienteEditando) {
        await api.put(
          `/pacientes/${pacienteEditando.id}`,
          datosPaciente
        )
        setMensaje('Paciente actualizado correctamente.')
      } else {
        await api.post('/pacientes/', datosPaciente)
        setMensaje('Paciente registrado correctamente.')
      }

      await cargarPacientes()
      setMostrarFormulario(false)
      setFormulario(formularioInicial)
      setPacienteEditando(null)
    } catch (err) {
      setError(
        err.response?.data?.detail?.[0]?.msg ||
        err.response?.data?.detail ||
        'No se pudo guardar el paciente. Revisá los datos.'
      )
    }
  }

  const eliminarPaciente = async (paciente) => {
    const confirmar = window.confirm(
      `¿Seguro que querés eliminar a ${paciente.nombre} ${paciente.apellido}?`
    )

    if (!confirmar) return

    try {
      await api.delete(`/pacientes/${paciente.id}`)
      setMensaje('Paciente eliminado correctamente.')
      setError('')
      await cargarPacientes()
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'No se pudo eliminar el paciente.'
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
              <Users size={27} />
            </div>
            <div>
              <h1>Pacientes</h1>
              <p>Administración de pacientes registrados</p>
            </div>
          </div>
        </div>

        <button className="patients-add-button" onClick={abrirNuevo}>
          <Plus size={19} />
          Nuevo paciente
        </button>
      </header>

      <section className="patients-summary">
        <div>
          <span>Total de pacientes</span>
          <h2>{pacientes.length}</h2>
          <small>Pacientes registrados en MediTurnos</small>
        </div>
        <Users size={42} />
      </section>

      {mensaje && <div className="patients-success">{mensaje}</div>}
      {error && <div className="patients-error">{error}</div>}

      <section className="patients-list-card">
        <div className="patients-list-heading">
          <div>
            <h2>Listado de pacientes</h2>
            <p>Consultá y administrá la información de tus pacientes</p>
          </div>

          <div className="patients-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Buscar por nombre o DNI..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
        </div>

        <div className="patients-table-wrapper">
          <table className="patients-table">
            <thead>
              <tr>
                <th>DNI</th>
                <th>PACIENTE</th>
                <th>TELÉFONO</th>
                <th>CORREO</th>
                <th>ACCIONES</th>
              </tr>
            </thead>

            <tbody>
              {cargando ? (
                <tr>
                  <td colSpan="5">Cargando pacientes...</td>
                </tr>
              ) : pacientesFiltrados.length === 0 ? (
                <tr>
                  <td colSpan="5">No se encontraron pacientes.</td>
                </tr>
              ) : (
                pacientesFiltrados.map((paciente) => (
                  <tr key={paciente.id}>
                    <td>{paciente.dni}</td>
                    <td>
                      <strong>
                        {paciente.nombre} {paciente.apellido}
                      </strong>
                    </td>
                    <td>{paciente.telefono || '-'}</td>
                    <td>{paciente.email || '-'}</td>
                    <td>
                      <div className="patients-actions">
                        <button
                          title="Editar"
                          onClick={() => abrirEdicion(paciente)}
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          title="Eliminar"
                          onClick={() => eliminarPaciente(paciente)}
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
                  {pacienteEditando ? 'Editar paciente' : 'Nuevo paciente'}
                </h2>
                <p>Completá los datos personales</p>
              </div>

              <button
                type="button"
                onClick={() => setMostrarFormulario(false)}
                aria-label="Cerrar formulario"
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={guardarPaciente}>
              <div className="patients-form-grid">
                <label>
                  DNI *
                  <input
                    type="text"
                    name="dni"
                    value={formulario.dni}
                    onChange={manejarCambio}
                    minLength={7}
                    maxLength={15}
                    pattern="[0-9]{7,15}"
                    inputMode="numeric"
                    title="Ingresá entre 7 y 15 números."
                    required
                  />
                </label>

                <label>
                  Nombre *
                  <input
                    type="text"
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
                    type="text"
                    name="apellido"
                    value={formulario.apellido}
                    onChange={manejarCambio}
                    maxLength={80}
                    required
                  />
                </label>

                <label>
                  Fecha de nacimiento *
                  <input
                    type="date"
                    name="fecha_nacimiento"
                    value={formulario.fecha_nacimiento}
                    onChange={manejarCambio}
                    max={fechaMaxima}
                    required
                  />
                </label>

                <label>
                  Teléfono
                  <input
                    type="tel"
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
                  Dirección
                  <input
                    type="text"
                    name="direccion"
                    value={formulario.direccion}
                    onChange={manejarCambio}
                    maxLength={150}
                  />
                </label>
              </div>

              {error && <div className="patients-error">{error}</div>}

              <div className="patients-form-actions">
                <button
                  type="button"
                  className="patients-cancel-button"
                  onClick={() => setMostrarFormulario(false)}
                >
                  Cancelar
                </button>

                <button type="submit" className="patients-save-button">
                  {pacienteEditando ? 'Guardar cambios' : 'Registrar paciente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Pacientes
