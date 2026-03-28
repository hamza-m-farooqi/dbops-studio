from pydantic import BaseModel, EmailStr
from typing import Optional

class UserCreate(BaseModel):
    org_name: str
    email: EmailStr
    password: str
    confirm_password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str

class ConnectionCreate(BaseModel):
    name: str
    host: str
    port: int
    db_user: str
    password: str
    database_name: Optional[str] = None

class ConnectionOut(BaseModel):
    id: int
    name: str
    host: str
    port: int
    db_user: str
    database_name: Optional[str]

    model_config = {"from_attributes": True}
