"""Authentication routes.

Handles user registration, login, and password reset endpoints.
"""

from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import create_access_token
from app.database import get_db
from app.repositories.password_reset_repository import PasswordResetRepository
from app.repositories.user_repository import UserRepository
from app.services.auth_service import AuthService
from app.schemas.auth import (
    ForgotPassword,
    ResetPassword,
    Token,
    UserLogin,
    UserOut,
    UserRegister,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def get_auth_service(db: Session = Depends(get_db)) -> AuthService:
    """Dependency that provides an AuthService with repositories."""
    return AuthService(
        user_repo=UserRepository(db),
        password_reset_repo=PasswordResetRepository(db),
    )


@router.post(
    "/register",
    response_model=UserOut,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new user",
)
def register(
    user_in: UserRegister,
    auth_service: AuthService = Depends(get_auth_service),
):
    """Register a new user account.

    - Passwords are hashed with bcrypt before storage
    - Users are created with the USER role by default
    - Email must be unique
    - Users cannot register themselves as ADMIN
    """
    try:
        user = auth_service.register_user(
            name=user_in.name,
            email=user_in.email,
            password=user_in.password,
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )
    return user


@router.post(
    "/login",
    response_model=Token,
    summary="Login and receive a JWT access token",
)
def login(
    user_in: UserLogin,
    auth_service: AuthService = Depends(get_auth_service),
):
    """Authenticate a user and return a JWT access token.

    - Verifies email and password against stored credentials
    - Returns a JWT access token on success
    """
    user = auth_service.authenticate_user(
        email=user_in.email,
        password=user_in.password,
    )
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = create_access_token(
        data={"sub": str(user.id), "role": user.role.value}
    )
    return {"access_token": access_token, "token_type": "bearer"}


@router.post(
    "/forgot-password",
    status_code=status.HTTP_200_OK,
    summary="Request password reset",
)
def forgot_password(
    forgot_in: ForgotPassword,
    auth_service: AuthService = Depends(get_auth_service),
):
    """Request a password reset.

    - Accepts an email address
    - Generates a reset token (emailed in production, logged in dev)
    - Always returns success to prevent email enumeration
    """
    token = auth_service.forgot_password(email=forgot_in.email)
    response: dict[str, str] = {
        "message": "If an account exists with this email, a password reset link has been sent."
    }
    if token and get_settings().debug:
        response["dev_reset_token"] = token
    return response


@router.post(
    "/reset-password",
    status_code=status.HTTP_200_OK,
    summary="Reset password using reset token",
)
def reset_password(
    reset_in: ResetPassword,
    auth_service: AuthService = Depends(get_auth_service),
):
    """Reset a user's password using a valid reset token.

    - Validates the reset token
    - Updates the user's password
    - Marks the token as used
    """
    auth_service.reset_password(
        token=reset_in.token,
        new_password=reset_in.new_password,
    )
    return {"message": "Password has been reset successfully. You can now log in."}
