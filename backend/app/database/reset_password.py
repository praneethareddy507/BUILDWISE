from getpass import getpass

from app.database.session import SessionLocal
from app.models import User
from app.core.security import hash_password


def reset_password():
    db = SessionLocal()

    try:
        email = input("Enter registered email: ").strip()

        user = db.query(User).filter(
            User.email == email
        ).first()

        if not user:
            print("User not found!")
            return

        password = getpass("Enter new password: ")
        confirm = getpass("Confirm new password: ")

        if len(password) < 8:
            print("Password must contain at least 8 characters")
            return

        if password != confirm:
            print("Passwords do not match!")
            return

        user.hashed_password = hash_password(password)

        db.commit()

        print("Password reset successfully!")
        print(f"Email: {user.email}")
        print(f"Role: {user.role.name}")

    except Exception as e:
        db.rollback()
        print(f"Error: {e}")

    finally:
        db.close()


if __name__ == "__main__":
    reset_password()