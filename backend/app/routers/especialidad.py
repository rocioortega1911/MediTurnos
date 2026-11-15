
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from typing import List

from app.database import get_db
from app.models.models import EspecialidadModel
from app.schemas.schemas import EspecialidadCreate, EspecialidadUpdate, EspecialidadResponse
from app.security import require_roles

router = APIRouter(prefix="/especialidades", tags=["Especialidades"])


@router.get("/", response_model=List[EspecialidadResponse])
async def obtener_especialidades(
    db: AsyncSession = Depends(get_db),
    usuario=Depends(require_roles([
        "administrador", "recepcionista", "medico", "paciente"
    ]))
):
    result = await db.execute(select(EspecialidadModel))
    return result.scalars().all()


@router.get("/{especialidad_id}", response_model=EspecialidadResponse)
async def obtener_especialidad(
    especialidad_id: int,
    db: AsyncSession = Depends(get_db),
    usuario=Depends(require_roles([
        "administrador", "recepcionista", "medico", "paciente"
    ]))
):
    result = await db.execute(
        select(EspecialidadModel).where(
            EspecialidadModel.id == especialidad_id
        )
    )
    especialidad = result.scalar_one_or_none()

    if not especialidad:
        raise HTTPException(404, "Especialidad no encontrada")

    return especialidad


@router.post("/", response_model=EspecialidadResponse, status_code=201)
async def crear_especialidad(
    especialidad: EspecialidadCreate,
    db: AsyncSession = Depends(get_db),
    usuario=Depends(require_roles(["administrador"]))
):
    result = await db.execute(
        select(EspecialidadModel).where(
            EspecialidadModel.nombre == especialidad.nombre
        )
    )

    if result.scalar_one_or_none():
        raise HTTPException(400, "Ya existe esa especialidad")

    nueva = EspecialidadModel(**especialidad.model_dump())
    db.add(nueva)
    await db.commit()
    await db.refresh(nueva)

    return nueva


@router.put("/{especialidad_id}", response_model=EspecialidadResponse)
async def actualizar_especialidad(
    especialidad_id: int,
    datos: EspecialidadUpdate,
    db: AsyncSession = Depends(get_db),
    usuario=Depends(require_roles(["administrador"]))
):
    result = await db.execute(
        select(EspecialidadModel).where(
            EspecialidadModel.id == especialidad_id
        )
    )
    especialidad = result.scalar_one_or_none()

    if not especialidad:
        raise HTTPException(404, "Especialidad no encontrada")

    for key, value in datos.model_dump(exclude_unset=True).items():
        setattr(especialidad, key, value)

    await db.commit()
    await db.refresh(especialidad)

    return especialidad


@router.delete("/{especialidad_id}", status_code=204)
async def eliminar_especialidad(
    especialidad_id: int,
    db: AsyncSession = Depends(get_db),
    usuario=Depends(require_roles(["administrador"]))
):
    result = await db.execute(
        select(EspecialidadModel).where(
            EspecialidadModel.id == especialidad_id
        )
    )
    especialidad = result.scalar_one_or_none()

    if not especialidad:
        raise HTTPException(404, "Especialidad no encontrada")

    try:
        await db.delete(especialidad)
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            409,
            "No se puede eliminar la especialidad porque tiene médicos asociados"
        )

    return
