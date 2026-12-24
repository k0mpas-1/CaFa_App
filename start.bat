@echo off
cd /d "%~dp0"

if not exist venv (
    echo Creating virtual environment...
    python -m venv venv
    echo Installing dependencies...
    venv\Scripts\pip install -r requirements.txt
)

echo Starting CAFA server on http://localhost:4349
start http://localhost:4349
venv\Scripts\uvicorn backend.main:app --reload --host 127.0.0.1 --port 4349
pause
