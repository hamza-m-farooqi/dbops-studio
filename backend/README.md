# DBOps Studio - Backend

This is the FastAPI backend API for the DBOps Studio project. It handles managing organizations, users, and the encrypted connection store in the PostgreSQL configuration state.

## Installation

We strictly use `uv` and Python 3.10+ for this backend.

```bash
cd backend
uv sync # or create venv and copy install script
source .venv/bin/activate
```

## Configuration

Duplicate `.env.example` to `.env` and adjust the variables, including valid PostgreSQL connection details and security tokens.

## Running the Application

```bash
uv run uvicorn app.main:app --reload
```
API runs on `http://localhost:8000`.

## Testing

```bash
python -m pytest tests/
```
