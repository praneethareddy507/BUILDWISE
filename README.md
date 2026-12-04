
# BuildWise

## Construction Project, Tender, Cost and Labour Management System

BuildWise is a full-stack construction management application designed to streamline construction projects, workforce management, attendance tracking, wage calculations, contractor management, tender processing and financial monitoring through a centralized platform.

## Features

### Authentication and Authorization
- User registration and login
- JWT-based authentication
- Secure password hashing
- Role-based access control
- Protected frontend routes

### Project Management
- Create and manage construction projects
- Track project status and timelines
- Monitor estimated budgets
- View project financial summaries

### Labour Management
- Register construction workers
- Assign workers to projects
- Maintain worker information
- Track daily attendance
- Manage present, absent and half-day attendance

### Wage and Payment Management
- Calculate wages based on attendance
- Generate labour payment records
- Track paid and pending amounts
- Record partial payments

### Contractor and Tender Management
- Manage contractor information
- Create construction tenders
- Manage tender applications
- Approve or reject applications
- Generate contracts

### Financial Management
- Bill of Quantities (BOQ)
- Project expense tracking
- Budget utilization monitoring
- Financial reports
- Labour cost tracking

### Dashboard
- Project statistics
- Workforce statistics
- Financial overview
- Construction management analytics

## Technology Stack

### Frontend
- React.js
- JavaScript
- Tailwind CSS
- Axios
- React Router
- Recharts
- Lucide React
- Vite

### Backend
- Python
- FastAPI
- SQLAlchemy
- Pydantic
- Alembic
- Uvicorn

### Database
- PostgreSQL

### Security
- JSON Web Tokens (JWT)
- OAuth2
- Argon2 password hashing
- Role-based access control
- CORS middleware

### Development Tools
- Git
- GitHub
- VS Code
- pgAdmin
- Swagger UI

## System Architecture

React Frontend
        |
        | REST API / HTTP
        |
FastAPI Backend
        |
        | SQLAlchemy ORM
        |
PostgreSQL Database

## User Roles

| Role | Responsibilities |
|------|------------------|
| Admin | System administration and user management |
| Project Manager | Projects, tenders and financial management |
| Site Engineer | Site operations and attendance |
| Labour Manager | Workforce, attendance and payments |
| Contractor | View available tenders and permitted project information |

## Project Structure

    BuildWise/
    ├── backend/
    │   ├── app/
    │   │   ├── api/
    │   │   ├── core/
    │   │   ├── database/
    │   │   ├── models/
    │   │   ├── schemas/
    │   │   └── main.py
    │   ├── alembic/
    │   ├── alembic.ini
    │   └── requirements.txt
    ├── frontend/
    │   ├── src/
    │   │   ├── api/
    │   │   ├── components/
    │   │   ├── context/
    │   │   ├── hooks/
    │   │   ├── layouts/
    │   │   ├── pages/
    │   │   ├── routes/
    │   │   ├── services/
    │   │   ├── utils/
    │   │   ├── App.jsx
    │   │   └── main.jsx
    │   ├── package.json
    │   └── vite.config.js
    ├── .gitignore
    └── README.md

## Installation and Setup

### Prerequisites

- Python
- Node.js and npm
- PostgreSQL
- Git

### Backend Setup

    cd backend
    python -m venv venv
    .\venv\Scripts\Activate.ps1
    pip install -r requirements.txt

Create a .env file inside the backend folder.

    PROJECT_NAME=BuildWise
    DATABASE_URL=postgresql+psycopg://username:password@localhost:5432/buildwise_db
    SECRET_KEY=replace_with_secure_secret
    ALGORITHM=HS256
    ACCESS_TOKEN_EXPIRE_MINUTES=30
    FRONTEND_URL=http://localhost:5173

Run database migrations:

    python -m alembic upgrade head

Start the backend:

    python -m uvicorn app.main:app --reload

### Frontend Setup

Open another terminal:

    cd frontend
    npm install

Create a .env file inside the frontend folder.

    VITE_API_BASE_URL=http://127.0.0.1:8000

Start the frontend:

    npm run dev

## Application URLs

- Frontend: http://localhost:5173
- Backend: http://127.0.0.1:8000
- Swagger Documentation: http://127.0.0.1:8000/docs
- Health Check: http://127.0.0.1:8000/health

## Planned Deployment

- Frontend: Vercel
- Backend: Render
- Database: Neon PostgreSQL

## Future Enhancements

- Real-time notifications
- Construction material inventory
- Document management
- Advanced financial analytics
- Mobile application
- Payment gateway integration

## Project Status

Core application modules have been implemented.
Integration testing and deployment are in progress.

## Conclusion

BuildWise provides a centralized platform for managing construction operations, reducing manual administrative work and improving workforce and financial tracking.
