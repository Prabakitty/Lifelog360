@echo off
cd /d "%~dp0"
C:/Users/Praba/AppData/Local/Programs/Python/Python314/python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
