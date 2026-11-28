from pydantic import BaseModel, EmailStr
from app.models.user import UserRole
from pydantic import BaseModel, Field




class UserRegister(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    phone: str | None = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):

    id: int

    full_name: str

    email: str

    phone: str | None = None

    role: UserRole

    is_active: bool = True

    membership_id: str | None = None

    class Config:
        from_attributes = True


class UserProfileResponse(BaseModel):

    id: int
    full_name: str
    email: str
    phone: str | None = None
    role: str
    membership_id: str | None = None

    class Config:
        from_attributes = True

class UserProfileUpdate(BaseModel):
    full_name: str
    phone: str | None = None

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8)


class MessageResponse(BaseModel):
    message: str




class UserRoleUpdate(BaseModel):
    role: UserRole