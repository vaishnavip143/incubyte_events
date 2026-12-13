"""Pydantic schemas for authentication.

Validates request and response data for user registration and login.
"""

from pydantic import BaseModel, EmailStr, Field


class UserRegister(BaseModel):
    """Request schema for user registration."""

    name: str = Field(..., min_length=1, max_length=100, description="Full name")
    email: EmailStr = Field(..., description="Email address")
    password: str = Field(
        ...,
        min_length=8,
        max_length=128,
        description="Password (min 8 characters)",
    )


class UserLogin(BaseModel):
    """Request schema for user login."""

    email: EmailStr = Field(..., description="Email address")
    password: str = Field(..., description="Password")


class UserOut(BaseModel):
    """Response schema for user data (never includes password_hash)."""

    id: int
    name: str
    email: str
    role: str

    model_config = {"from_attributes": True}


class Token(BaseModel):
    """JWT token response schema."""

    access_token: str
    token_type: str = "bearer"
