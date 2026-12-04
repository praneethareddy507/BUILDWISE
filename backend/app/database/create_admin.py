from app.database.session import SessionLocal
from app.models import User, Role


def create_admin():
    db = SessionLocal()

    try:
        email = input("Enter registered user email: ").strip()

        user = db.query(User).filter(
            User.email == email
        ).first()

        if not user:
            print("User not found. Register the user first.")
            return

        admin_role = db.query(Role).filter(
            Role.name == "Admin"
        ).first()

        if not admin_role:
            print("Admin role not found.")
            return

        user.role_id = admin_role.id

        db.commit()

        print("Admin role assigned successfully!")
        print(f"Email: {user.email}")
        print(f"Role: {admin_role.name}")

    except Exception as e:
        db.rollback()
        print(f"Error: {e}")

    finally:
        db.close()


if __name__ == "__main__":
    create_admin()