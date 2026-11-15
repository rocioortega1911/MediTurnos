
import { useEffect, useState } from 'react'
import {
  FileText,
  BarChart3,
  Stethoscope,
  ArrowLeft,
  Download,
  FileSpreadsheet,
} from 'lucide-react'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import * as XLSX from 'xlsx'
import api from '../services/api'

function Reportes({ onVolver }) {
  const [turnos, setTurnos] = useState([])
  const [especialidades, setEspecialidades] = useState([])
  const [medicos, setMedicos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const cargarReportes = async () => {
      try {
        setCargando(true)
        setError('')

        const [resTurnos, resEspecialidades, resMedicos] =
          await Promise.all([
            api.get('/reportes/turnos-detallados'),
            api.get('/reportes/estadisticas-por-especialidad'),
            api.get('/reportes/medicos-alta-demanda'),
          ])

        setTurnos(resTurnos.data)
        setEspecialidades(resEspecialidades.data)
        setMedicos(resMedicos.data)
      } catch (err) {
        console.error(err)
        setError(
          'No se pudieron cargar los reportes. Verificá tu sesión e intentá nuevamente.'
        )
      } finally {
        setCargando(false)
      }
    }

    cargarReportes()
  }, [])

  const totalTurnos = turnos.length
  const totalEspecialidades = especialidades.length
  const medicoMasSolicitado = medicos[0]?.medico || 'Sin datos'

  const obtenerEstado = (estado) => {
    const estados = {
      pendiente: 'Pendiente',
      confirmado: 'Confirmado',
      atendido: 'Atendido',
      cancelado: 'Cancelado',
    }

    return estados[estado] || estado
  }

  // EXPORTAR PDF
  const exportarPDF = () => {
    const documento = new jsPDF()

    documento.setFontSize(20)
    documento.text('MediTurnos - Reportes', 14, 18)

    documento.setFontSize(11)
    documento.text('Estadisticas e informacion del sistema', 14, 26)
    documento.text(
      `Fecha de generacion: ${new Date().toLocaleDateString('es-AR')}`,
      14,
      33
    )

    documento.setFontSize(14)
    documento.text('Turnos detallados', 14, 44)

    autoTable(documento, {
      startY: 49,
      head: [[
        'Fecha',
        'Paciente',
        'DNI',
        'Medico',
        'Especialidad',
        'Estado',
      ]],
      body: turnos.map((turno) => [
        new Date(turno.fecha_hora).toLocaleString('es-AR'),
        turno.paciente,
        turno.paciente_dni,
        turno.medico,
        turno.especialidad,
        obtenerEstado(turno.estado),
      ]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [36, 91, 137] },
    })

    let posicion = documento.lastAutoTable.finalY + 15

    documento.setFontSize(14)
    documento.text('Estadisticas por especialidad', 14, posicion)

    autoTable(documento, {
      startY: posicion + 5,
      head: [[
        'Especialidad',
        'Total',
        'Pendientes',
        'Confirmados',
        'Atendidos',
        'Cancelados',
      ]],
      body: especialidades.map((item) => [
        item.especialidad,
        item.total_turnos,
        item.pendientes,
        item.confirmados,
        item.atendidos,
        item.cancelados,
      ]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [36, 91, 137] },
    })

    posicion = documento.lastAutoTable.finalY + 15

    if (posicion > 250) {
      documento.addPage()
      posicion = 20
    }

    documento.setFontSize(14)
    documento.text('Medicos con mayor demanda', 14, posicion)

    autoTable(documento, {
      startY: posicion + 5,
      head: [[
        'Medico',
        'Matricula',
        'Especialidad',
        'Total de turnos',
      ]],
      body: medicos.map((medico) => [
        medico.medico,
        medico.matricula,
        medico.especialidad,
        medico.total_turnos,
      ]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [36, 91, 137] },
    })

    documento.save('MediTurnos_Reportes.pdf')
  }

  // EXPORTAR EXCEL
  const exportarExcel = () => {
    const libro = XLSX.utils.book_new()

    const hojaTurnos = XLSX.utils.json_to_sheet(
      turnos.map((turno) => ({
        Fecha: new Date(turno.fecha_hora).toLocaleString('es-AR'),
        Paciente: turno.paciente,
        DNI: turno.paciente_dni,
        Medico: turno.medico,
        Especialidad: turno.especialidad,
        Estado: obtenerEstado(turno.estado),
      }))
    )

    const hojaEspecialidades = XLSX.utils.json_to_sheet(
      especialidades.map((item) => ({
        Especialidad: item.especialidad,
        Total: item.total_turnos,
        Pendientes: item.pendientes,
        Confirmados: item.confirmados,
        Atendidos: item.atendidos,
        Cancelados: item.cancelados,
      }))
    )

    const hojaMedicos = XLSX.utils.json_to_sheet(
      medicos.map((medico) => ({
        Medico: medico.medico,
        Matricula: medico.matricula,
        Especialidad: medico.especialidad,
        Total_de_turnos: medico.total_turnos,
      }))
    )

    XLSX.utils.book_append_sheet(libro, hojaTurnos, 'Turnos')
    XLSX.utils.book_append_sheet(libro, hojaEspecialidades, 'Especialidades')
    XLSX.utils.book_append_sheet(libro, hojaMedicos, 'Medicos')

    XLSX.writeFile(libro, 'MediTurnos_Reportes.xlsx')
  }

  if (cargando) {
    return (
      <div className="reports-page text-center">
        <p>Cargando reportes...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="reports-page">
        <div className="alert alert-danger">{error}</div>
        <button className="reports-back-button" onClick={onVolver}>
          <ArrowLeft size={17} />
          Volver al inicio
        </button>
      </div>
    )
  }

  return (
    <div className="reports-page">

      <div className="reports-header">
        <div>
          <h2>Reportes</h2>
          <p>Estadísticas e información de MediTurnos</p>
        </div>

        <button className="reports-back-button" onClick={onVolver}>
          <ArrowLeft size={17} />
          Volver al inicio
        </button>
      </div>

      <div className="reports-export-buttons">
        <button className="reports-pdf-button" onClick={exportarPDF}>
          <Download size={18} />
          Exportar PDF
        </button>

        <button className="reports-excel-button" onClick={exportarExcel}>
          <FileSpreadsheet size={18} />
          Exportar Excel
        </button>
      </div>

      <section className="reports-statistics">

        <article className="reports-stat-card">
          <div className="reports-stat-icon">
            <FileText size={25} />
          </div>
          <div>
            <h3>{totalTurnos}</h3>
            <span>Turnos registrados</span>
          </div>
        </article>

        <article className="reports-stat-card">
          <div className="reports-stat-icon green">
            <BarChart3 size={25} />
          </div>
          <div>
            <h3>{totalEspecialidades}</h3>
            <span>Especialidades con turnos</span>
          </div>
        </article>

        <article className="reports-stat-card">
          <div className="reports-stat-icon purple">
            <Stethoscope size={25} />
          </div>
          <div>
            <h3>{medicoMasSolicitado}</h3>
            <span>Médico con mayor demanda</span>
          </div>
        </article>

      </section>

      <section className="reports-card">
        <h3>Turnos detallados</h3>

        <div className="reports-table-wrapper">
          <table className="reports-table">
            <thead>
              <tr>
                <th>Fecha y hora</th>
                <th>Paciente</th>
                <th>DNI</th>
                <th>Médico</th>
                <th>Especialidad</th>
                <th>Estado</th>
              </tr>
            </thead>

            <tbody>
              {turnos.length > 0 ? (
                turnos.map((turno) => (
                  <tr key={turno.turno_id}>
                    <td>{new Date(turno.fecha_hora).toLocaleString('es-AR')}</td>
                    <td>{turno.paciente}</td>
                    <td>{turno.paciente_dni}</td>
                    <td>{turno.medico}</td>
                    <td>{turno.especialidad}</td>
                    <td>
                      <span className={`reports-status ${turno.estado}`}>
                        {obtenerEstado(turno.estado)}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="reports-empty">
                    No hay turnos registrados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="reports-card">
        <h3>Estadísticas por especialidad</h3>

        <div className="reports-table-wrapper">
          <table className="reports-table">
            <thead>
              <tr>
                <th>Especialidad</th>
                <th>Total</th>
                <th>Pendientes</th>
                <th>Confirmados</th>
                <th>Atendidos</th>
                <th>Cancelados</th>
              </tr>
            </thead>

            <tbody>
              {especialidades.length > 0 ? (
                especialidades.map((item) => (
                  <tr key={item.especialidad_id}>
                    <td>{item.especialidad}</td>
                    <td>{item.total_turnos}</td>
                    <td>{item.pendientes}</td>
                    <td>{item.confirmados}</td>
                    <td>{item.atendidos}</td>
                    <td>{item.cancelados}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="reports-empty">
                    No hay estadísticas disponibles.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="reports-card">
        <h3>Médicos con mayor demanda</h3>

        <div className="reports-table-wrapper">
          <table className="reports-table">
            <thead>
              <tr>
                <th>Médico</th>
                <th>Matrícula</th>
                <th>Especialidad</th>
                <th>Total de turnos</th>
              </tr>
            </thead>

            <tbody>
              {medicos.length > 0 ? (
                medicos.map((medico) => (
                  <tr key={medico.medico_id}>
                    <td>{medico.medico}</td>
                    <td>{medico.matricula}</td>
                    <td>{medico.especialidad}</td>
                    <td>{medico.total_turnos}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4" className="reports-empty">
                    No hay datos disponibles.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

    </div>
  )
}

export default Reportes
