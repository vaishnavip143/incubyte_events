"""Event Ticket Booking System - FastAPI application entry point.

This module creates the FastAPI application instance and registers
the base routes. Additional routers (auth, events, bookings) are
included in later phases.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes.auth import router as auth_router
from app.routes.event import router as event_router
from app.routes.booking import router as booking_router

app = FastAPI(
    title="Event Ticket Booking System",
    description="Backend API for booking event tickets.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(event_router)
app.include_router(booking_router)


@app.get("/", tags=["Root"])
def read_root():
    """Root endpoint to confirm the API is running."""
    return {"message": "Welcome to the Event Ticket Booking System API"}


@app.get("/health", tags=["Health"])
def health_check():
    """Health check endpoint used to verify the application is up."""
    return {"status": "healthy"}
