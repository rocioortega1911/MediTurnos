
import asyncio
from sqlalchemy import select

from app.database import AsyncSessionLocal, engine
from app.models.models import UsuarioModel
from app.security import get_password_hash


async def main():
    contrasenas = {
        "admin_medi": "MediTurnos2026!",
        "recepcion_medi": "Recepcion123",
        "medico_medi": "Medico123",
        "paciente_medi": "Paciente123"
    }

    try:
        async with AsyncSessionLocal() as db:
            for username, password in contrasenas.items():
                resultado = await db.execute(
                    select(UsuarioModel).where(
                        UsuarioModel.username == username
                    )
                )

                usuario = resultado.scalar_one_or_none()

                if usuario:
                    usuario.hashed_password = get_password_hash(password)
                    print(f"Contraseña actualizada para: {username}")
                else:
                    print(f"No se encontró: {username}")

            await db.commit()

        print("¡Todos los usuarios fueron procesados correctamente!")

    finally:
        await engine.dispose()


asyncio.run(main())
