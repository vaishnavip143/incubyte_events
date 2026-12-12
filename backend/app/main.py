"""Event Ticket Booking System - FastAPI application entry point.

This module creates the FastAPI application instance and registers
the base routes. Additional routers (auth, events, bookings) are
included in later phases.
"""

from fastapi import FastAPI

app = FastAPI(
    title="Event Ticket Booking System",
    description="Backend API for booking event tickets.",
    version="0.1.0",
)


@app.get("/", tags=["Root"])
def read_root():
    """Root endpoint to confirm the API is running."""
    return {"message": "Welcome to the Event Ticket Booking System API"}


@app.get("/health", tags=["Health"])
def health_check():
    """Health check endpoint used to verify the application is up."""
    return {"status": "healthy"}
