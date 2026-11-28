import app.models  # noqa: F401 - registers all model classes for relationship resolution
from app.models.review import Review  # noqa: F401
from app.database.database import SessionLocal
from app.models.user import User
from app.models.enums import UserRole
from app.core.security import hash_password

db = SessionLocal()

users = [
    {
        "full_name": "Arin Member",
        "email": "arin1@gmail.com",
        "password": "20042004",
        "role": UserRole.MEMBER,
    },
    {
        "full_name": "Library Staff",
        "email": "library@gmail.com",
        "password": "20042004",
        "role": UserRole.LIBRARIAN,
    },
    {
        "full_name": "Admin User",
        "email": "admin@gmail.com",
        "password": "20042004",
        "role": UserRole.ADMIN,
    },
]

for u in users:
    existing = db.query(User).filter(User.email == u["email"]).first()
    if existing:
        print(f"Skipping (already exists): {u['email']}")
        continue

    user = User(
        full_name=u["full_name"],
        email=u["email"],
        password_hash=hash_password(u["password"]),
        role=u["role"],
    )
    db.add(user)
    print(f"Created: {u['email']} / {u['password']} ({u['role'].value})")

db.commit()
db.close()
