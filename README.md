# Hackathon Starter

A ready-to-go full-stack template: **React (Vite) + Flask**.

## Prerequisites (already installed)

- Node.js + npm
- Python 3 + pip
- Git

## Project structure

```
hackathon-starter/
├── backend/        # Flask API
├── frontend/       # React + Vite
├── .gitignore
└── README.md
```

## Quick start

### 1. Backend (Flask)

```powershell
cd backend
pip install -r requirements.txt
python -m flask --app app run
# or: python app.py
```

Backend runs on `http://127.0.0.1:5000`

### 2. Frontend (React + Vite)

```powershell
cd frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:5173`

### 3. Test the connection

From the frontend, call the backend:

```js
fetch("http://127.0.0.1:5000/api/hello?name=Hacker")
  .then(res => res.json())
  .then(console.log)
```

Expected: `{ "message": "Hello, Hacker!" }`

## Useful commands

| Task | Command |
|------|---------|
| Init git repo | `git init && git add . && git commit -m "init"` |
| Install Python deps | `pip install -r backend/requirements.txt` |
| Install Node deps | `cd frontend && npm install` |
| Run Flask | `cd backend && python -m flask --app app run` |
| Run React | `cd frontend && npm run dev` |
| Build React | `cd frontend && npm run build` |

## Notes

- `flask-cors` is enabled so the React dev server can call the Flask API.
- If `flask` command isn't found, use `python -m flask ...` instead.
- Add your hackathon API keys to `backend/.env` (never commit real secrets).

Happy hacking! 🚀