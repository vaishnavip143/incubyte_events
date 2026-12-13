# AI Conversation Exports

This directory is intended to contain complete, unedited AI conversation exports as required by the assessment.

## Status

**No AI conversation exports are available in this directory.**

### Reason

This project was developed in an environment where AI conversation export functionality was not available. The AI assistant (OpenCode / Nemotron 3.5 Super VL Free) was used throughout the development process, but complete conversation logs could not be exported.

### What Was Used Instead

All AI contributions are documented transparently:

1. **AI Co-Author Trailers**: Every Git commit where AI contributed includes a `Co-authored-by: opencode <opencode@users.noreply.github.com>` trailer, as required by the assessment.

2. **My AI Usage Section**: The root README.md contains a detailed "My AI Usage" section explaining:
   - AI tools used (OpenCode / Nemotron 3.5 Super VL Free)
   - What each tool helped with
   - How AI-generated suggestions were reviewed and tested
   - What was implemented or modified by the developer
   - What was learned from AI-assisted development
   - Limitations or mistakes identified in AI-generated suggestions

3. **Git History**: The full TDD development history is preserved in Git commits, showing the Red-Green-Refactor cycle for every feature.

### AI Contributions Summary

The AI assistant helped with:
- Backend project structure and FastAPI initialization
- SQLAlchemy model design and Alembic migrations
- Pydantic schema design
- Service and repository layer implementation
- JWT security and role-based authorization
- FastAPI route handlers
- Pytest test suites (53 tests, all passing)
- React frontend with Vite, Tailwind CSS, React Router, Axios
- All 8 frontend pages
- Documentation (README files)

All AI-generated code was reviewed, tested, and verified before being committed. Issues identified in AI suggestions (passlib/bcrypt incompatibility, AsyncClient context manager, SQLAlchemy session management) were fixed during development.
