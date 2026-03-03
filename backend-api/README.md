# Backend API (Python)

## Run

1. Create virtual environment
2. Install dependencies

```bash
pip install -r requirements.txt
```

3. Start API

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Shortcuts (Windows)

From project root:

```bash
npm run backend
```

Or directly run:

```bash
backend-api\start-backend.bat
```

4. Test
- Health: `GET http://localhost:8000/health`
- Docs: `http://localhost:8000/docs`
