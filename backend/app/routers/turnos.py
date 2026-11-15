
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, text
from sqlalchemy.exc import OperationalError, IntegrityError, DBAPIError
from typing import List

from app.database import get_db
from app.models.models import TurnoModel, MedicoModel, PacienteModel
from app.schemas.schemas import TurnoCreate, TurnoUpdate, TurnoResponse
from app.security import require_roles

router = APIRouter(prefix="/turnos", tags=["Turnos"])


def filtrar_turnos_por_usuario(consulta, usuario):
    if usuario.rol == "medico":
        consulta = consulta.join(
            MedicoModel, MedicoModel.id == TurnoModel.medico_id
        ).where(MedicoModel.usuario_id == usuario.id)

    elif usuario.rol == "paciente":
        consulta = consulta.join(
            PacienteModel, PacienteModel.id == TurnoModel.paciente_id
        ).where(PacienteModel.usuario_id == usuario.id)

    return consulta


@router.get("/", response_model=List[TurnoResponse])
async def obtener_turnos(
    db: AsyncSession = Depends(get_db),
    usuario=Depends(require_roles(["administrador", "recepcionista", "medico", "paciente"]))
):
    consulta = select(TurnoModel)
    consulta = filtrar_turnos_por_usuario(consulta, usuario)

    result = await db.execute(consulta)
    return result.scalars().all()


@router.get("/{turno_id}", response_model=TurnoResponse)
async def obtener_turno(
    turno_id: int,
    db: AsyncSession = Depends(get_db),
    usuario=Depends(require_roles(["administrador", "recepcionista", "medico", "paciente"]))
):
    consulta = select(TurnoModel).where(TurnoModel.id == turno_id)
    consulta = filtrar_turnos_por_usuario(consulta, usuario)

    result = await db.execute(consulta)
    turno = result.scalar_one_or_none()

    if not turno:
        raise HTTPException(404, "Turno no encontrado o sin permiso")

    return turno


@router.post("/", response_model=TurnoResponse, status_code=201)
async def crear_turno(
    turno: TurnoCreate,
    db: AsyncSession = Depends(get_db),
    usuario=Depends(require_roles(["administrador", "recepcionista"]))
):
    try:
        await db.execute(
            text("""
                CALL registrar_turno(
                    :paciente_id, :medico_id, :fecha_hora, :motivo
                )
            """),
            {
                "paciente_id": turno.paciente_id,
                "medico_id": turno.medico_id,
                "fecha_hora": turno.fecha_hora,
                "motivo": turno.motivo
            }
        )
        await db.commit()

        result = await db.execute(
            select(TurnoModel).where(
                TurnoModel.medico_id == turno.medico_id,
                TurnoModel.fecha_hora == turno.fecha_hora
            )
        )
        return result.scalar_one()

    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            400,
            "El médico ya tiene un turno asignado en esa fecha y hora"
        )

    except (OperationalError, DBAPIError) as e:
        await db.rollback()
        mensaje = str(e.orig) if hasattr(e, "orig") else str(e)

        if "El paciente no existe" in mensaje:
            raise HTTPException(404, "El paciente no existe")

        if "El médico no existe o está inactivo" in mensaje:
            raise HTTPException(400, "El médico no existe o está inactivo")

        raise HTTPException(400, detail=f"Error en base de datos: {mensaje}")


@router.put("/{turno_id}", response_model=TurnoResponse)
async def actualizar_turno(
    turno_id: int,
    datos: TurnoUpdate,
    db: AsyncSession = Depends(get_db),
    usuario=Depends(require_roles(["administrador", "recepcionista"]))
):
    result = await db.execute(
        select(TurnoModel).where(TurnoModel.id == turno_id)
    )
    turno = result.scalar_one_or_none()

    if not turno:
        raise HTTPException(404, "Turno no encontrado")

    for key, value in datos.model_dump(exclude_unset=True).items():
        setattr(turno, key, value)

    try:
        await db.commit()
        await db.refresh(turno)
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            400,
            "Conflicto de horario: el médico ya posee un turno en esa fecha y hora"
        )

    return turno


@router.delete("/{turno_id}", status_code=204)
async def eliminar_turno(
    turno_id: int,
    db: AsyncSession = Depends(get_db),
    usuario=Depends(require_roles(["administrador"]))
):
    result = await db.execute(
        select(TurnoModel).where(TurnoModel.id == turno_id)
    )
    turno = result.scalar_one_or_none()

    if not turno:
        raise HTTPException(404, "Turno no encontrado")

    await db.delete(turno)
    await db.commit()

    return
