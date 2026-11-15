from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from typing import List

from app.database import get_db
from app.models.models import PacienteModel, TurnoModel, MedicoModel
from app.schemas.schemas import PacienteCreate, PacienteUpdate, PacienteResponse
from app.security import require_roles

router = APIRouter(prefix="/pacientes", tags=["Pacientes"])


@router.get("/", response_model=List[PacienteResponse])
async def obtener_pacientes(
    db: AsyncSession = Depends(get_db),
    usuario=Depends(require_roles([
        "administrador", "recepcionista", "medico", "paciente"
    ]))
):
    consulta = select(PacienteModel)

    if usuario.rol == "paciente":
        consulta = consulta.where(
            PacienteModel.usuario_id == usuario.id
        )

    elif usuario.rol == "medico":
        consulta = (
            consulta
            .join(TurnoModel, TurnoModel.paciente_id == PacienteModel.id)
            .join(MedicoModel, MedicoModel.id == TurnoModel.medico_id)
            .where(MedicoModel.usuario_id == usuario.id)
            .distinct()
        )

    resultado = await db.execute(consulta)
    return resultado.scalars().all()


@router.get("/{paciente_id}", response_model=PacienteResponse)
async def obtener_paciente(
    paciente_id: int,
    db: AsyncSession = Depends(get_db),
    usuario=Depends(require_roles([
        "administrador", "recepcionista", "medico", "paciente"
    ]))
):
    consulta = select(PacienteModel).where(
        PacienteModel.id == paciente_id
    )

    if usuario.rol == "paciente":
        consulta = consulta.where(
            PacienteModel.usuario_id == usuario.id
        )

    elif usuario.rol == "medico":
        consulta = (
            consulta
            .join(TurnoModel, TurnoModel.paciente_id == PacienteModel.id)
            .join(MedicoModel, MedicoModel.id == TurnoModel.medico_id)
            .where(MedicoModel.usuario_id == usuario.id)
        )

    resultado = await db.execute(consulta)
    paciente = resultado.scalars().first()

    if not paciente:
        raise HTTPException(
            status_code=404,
            detail="Paciente no encontrado o sin permiso"
        )

    return paciente


@router.post("/", response_model=PacienteResponse, status_code=201)
async def crear_paciente(
    paciente: PacienteCreate,
    db: AsyncSession = Depends(get_db),
    usuario=Depends(require_roles(["administrador", "recepcionista"]))
):
    nuevo_paciente = PacienteModel(**paciente.model_dump())

    db.add(nuevo_paciente)

    try:
        await db.commit()
        await db.refresh(nuevo_paciente)
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=400,
            detail="El DNI o usuario ya se encuentra registrado"
        )

    return nuevo_paciente


@router.put("/{paciente_id}", response_model=PacienteResponse)
async def actualizar_paciente(
    paciente_id: int,
    datos: PacienteUpdate,
    db: AsyncSession = Depends(get_db),
    usuario=Depends(require_roles(["administrador", "recepcionista"]))
):
    resultado = await db.execute(
        select(PacienteModel).where(PacienteModel.id == paciente_id)
    )

    paciente = resultado.scalar_one_or_none()

    if not paciente:
        raise HTTPException(404, "Paciente no encontrado")

    for campo, valor in datos.model_dump(exclude_unset=True).items():
        setattr(paciente, campo, valor)

    try:
        await db.commit()
        await db.refresh(paciente)
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=400,
            detail="No se pudo actualizar el paciente por un dato duplicado"
        )

    return paciente


@router.delete("/{paciente_id}", status_code=204)
async def eliminar_paciente(
    paciente_id: int,
    db: AsyncSession = Depends(get_db),
    usuario=Depends(require_roles(["administrador"]))
):
    resultado = await db.execute(
        select(PacienteModel).where(PacienteModel.id == paciente_id)
    )

    paciente = resultado.scalar_one_or_none()

    if not paciente:
        raise HTTPException(404, "Paciente no encontrado")

    await db.delete(paciente)

    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=400,
            detail="No se puede eliminar el paciente porque tiene turnos asociados"
        )

    return
