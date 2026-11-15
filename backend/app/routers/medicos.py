
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from typing import List

from app.database import get_db
from app.models.models import (
    MedicoModel,
    EspecialidadModel,
    TurnoModel,
    PacienteModel
)
from app.schemas.schemas import MedicoCreate, MedicoUpdate, MedicoResponse
from app.security import require_roles

router = APIRouter(prefix="/medicos", tags=["Médicos"])


@router.get("/", response_model=List[MedicoResponse])
async def obtener_medicos(
    db: AsyncSession = Depends(get_db),
    usuario=Depends(require_roles([
        "administrador", "recepcionista", "medico", "paciente"
    ]))
):
    if usuario.rol == "medico":
        consulta = select(MedicoModel).where(
            MedicoModel.usuario_id == usuario.id
        )

    elif usuario.rol == "paciente":
        consulta = (
            select(MedicoModel)
            .join(TurnoModel, TurnoModel.medico_id == MedicoModel.id)
            .join(PacienteModel, PacienteModel.id == TurnoModel.paciente_id)
            .where(PacienteModel.usuario_id == usuario.id)
            .distinct()
        )

    else:
        consulta = select(MedicoModel)

    result = await db.execute(consulta)
    return result.scalars().all()


@router.get("/{medico_id}", response_model=MedicoResponse)
async def obtener_medico(
    medico_id: int,
    db: AsyncSession = Depends(get_db),
    usuario=Depends(require_roles([
        "administrador", "recepcionista", "medico"
    ]))
):
    consulta = select(MedicoModel).where(MedicoModel.id == medico_id)

    if usuario.rol == "medico":
        consulta = consulta.where(MedicoModel.usuario_id == usuario.id)

    result = await db.execute(consulta)
    medico = result.scalar_one_or_none()

    if not medico:
        raise HTTPException(404, "Médico no encontrado o sin permiso")

    return medico


@router.post("/", response_model=MedicoResponse, status_code=201)
async def crear_medico(
    medico: MedicoCreate,
    db: AsyncSession = Depends(get_db),
    usuario=Depends(require_roles(["administrador", "recepcionista"]))
):
    res_esp = await db.execute(
        select(EspecialidadModel).where(
            EspecialidadModel.id == medico.especialidad_id
        )
    )

    if not res_esp.scalar_one_or_none():
        raise HTTPException(404, "La especialidad indicada no existe")

    res_mat = await db.execute(
        select(MedicoModel).where(MedicoModel.matricula == medico.matricula)
    )

    if res_mat.scalar_one_or_none():
        raise HTTPException(400, "Ya existe un médico con esa matrícula")

    nuevo_medico = MedicoModel(**medico.model_dump())
    db.add(nuevo_medico)

    try:
        await db.commit()
        await db.refresh(nuevo_medico)
    except IntegrityError:
        await db.rollback()
        raise HTTPException(409, "Conflicto al registrar el médico")

    return nuevo_medico


@router.put("/{medico_id}", response_model=MedicoResponse)
async def actualizar_medico(
    medico_id: int,
    datos: MedicoUpdate,
    db: AsyncSession = Depends(get_db),
    usuario=Depends(require_roles(["administrador", "recepcionista"]))
):
    result = await db.execute(
        select(MedicoModel).where(MedicoModel.id == medico_id)
    )
    medico = result.scalar_one_or_none()

    if not medico:
        raise HTTPException(404, "Médico no encontrado")

    cambios = datos.model_dump(exclude_unset=True)

    if cambios.get("especialidad_id") is not None:
        res_esp = await db.execute(
            select(EspecialidadModel).where(
                EspecialidadModel.id == cambios["especialidad_id"]
            )
        )
        if not res_esp.scalar_one_or_none():
            raise HTTPException(404, "La especialidad indicada no existe")

    if cambios.get("matricula") is not None:
        res_mat = await db.execute(
            select(MedicoModel).where(
                MedicoModel.matricula == cambios["matricula"],
                MedicoModel.id != medico_id
            )
        )
        if res_mat.scalar_one_or_none():
            raise HTTPException(400, "Ya existe otro médico con esa matrícula")

    for key, value in cambios.items():
        setattr(medico, key, value)

    try:
        await db.commit()
        await db.refresh(medico)
    except IntegrityError:
        await db.rollback()
        raise HTTPException(409, "Conflicto al modificar el médico")

    return medico


@router.delete("/{medico_id}", status_code=204)
async def eliminar_medico(
    medico_id: int,
    db: AsyncSession = Depends(get_db),
    usuario=Depends(require_roles(["administrador"]))
):
    result = await db.execute(
        select(MedicoModel).where(MedicoModel.id == medico_id)
    )
    medico = result.scalar_one_or_none()

    if not medico:
        raise HTTPException(404, "Médico no encontrado")

    try:
        await db.delete(medico)
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            409,
            "No se puede eliminar el médico porque tiene turnos asociados"
        )

    return
