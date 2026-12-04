
from app.database.session import SessionLocal
from app.models import Role


DEFAULT_ROLES = [
    ("Admin", "System administrator"),
    ("Project Manager", "Manages construction projects"),
    ("Site Engineer", "Manages site activities"),
    ("Contractor", "Manages construction work"),
    ("Labour Manager", "Manages labour and attendance"),
]


def seed_roles():
    db = SessionLocal()

    try:
        for role_name, description in DEFAULT_ROLES:
            existing_role = (
                db.query(Role)
                .filter(Role.name == role_name)
                .first()
            )

            if not existing_role:
                role = Role(
                    name=role_name,
                    description=description
                )
                db.add(role)

        db.commit()
        print("Default roles inserted successfully!")

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


if __name__ == "__main__":
    seed_roles()
