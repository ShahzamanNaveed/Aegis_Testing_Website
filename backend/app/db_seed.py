import asyncio
from sqlalchemy import select

from app.core.auth import hash_password
from app.core.database import AsyncSessionLocal
from app.core.models import User
from app.modules.booking.seed import seed_booking
from app.modules.ecommerce.seed import seed_ecommerce
from app.modules.education.seed import seed_education


async def seed_all() -> None:
    """Run idempotent seeders for admin user and all 3 website verticals."""
    async with AsyncSessionLocal() as db:
        admin = (
            await db.execute(select(User).where(User.email == "admin@aegis-test.com"))
        ).scalar_one_or_none()
        if admin is None:
            old_admin = (
                await db.execute(select(User).where(User.email == "admin@aegis-test.local"))
            ).scalar_one_or_none()
            if old_admin is not None:
                old_admin.email = "admin@aegis-test.com"
            else:
                db.add(
                    User(
                        email="admin@aegis-test.com",
                        name="Platform Admin",
                        role="admin",
                        password_hash=hash_password("admin123"),
                    )
                )
            await db.commit()

        await seed_ecommerce(db)
        await seed_booking(db)
        await seed_education(db)


if __name__ == "__main__":
    asyncio.run(seed_all())
    print("Seeded admin user, ecommerce, booking, and education data successfully.")
