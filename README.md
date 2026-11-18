# 🏗️ BUILDWISE – Construction Project, Tender, Cost & Labour Management System

**BuildWise** is a centralized, role-based construction management web application designed to simplify construction project operations. It integrates project planning, contractor management, tendering, budgeting, procurement, labour attendance, wage calculation and payment tracking into a single platform.

The system aims to improve operational efficiency, financial transparency and accountability throughout the construction project lifecycle.

---

## 📌 Project Overview

Construction projects involve multiple activities, including project planning, budgeting, procurement, tender management, contractor selection, labour administration and financial monitoring.

Managing these activities manually can result in inaccurate records, delayed payments, duplicated information and difficulty tracking project expenses.

BuildWise addresses these challenges by providing a centralized platform where authorized users can manage construction projects, monitor costs, track labour attendance and maintain financial records.

## 🎯 Objectives

- Centralize construction project information.
- Simplify contractor and tender management.
- Maintain project budgets and Bill of Quantities (BOQ).
- Track construction materials and procurement activities.
- Manage labour registration and project assignments.
- Record daily labour attendance.
- Automatically calculate wages based on attendance and daily rates.
- Track paid, partially paid and pending labour payments.
- Generate project-wise financial and labour reports.
- Provide secure access through role-based authentication.

## 🚀 Key Modules & Features

### 1. User Authentication & Role Management
- Secure user registration and login.
- JWT-based authentication.
- Role-Based Access Control (RBAC).
- Restrict access to authorized functionalities based on user roles.

### 2. Construction Project Management
- Create and manage construction projects.
- Maintain project details and timelines.
- Monitor project budgets and progress.
- Track project-related activities.

### 3. Contractor Management
- Register and manage contractors.
- Maintain contractor contact information.
- Associate contractors with construction projects.
- Track contractor-related records.

### 4. Budget & BOQ Management
- Prepare and manage project budgets.
- Maintain Bill of Quantities (BOQ).
- Record item descriptions, quantities and rates.
- Monitor estimated and actual project costs.

### 5. Tender Management
- Create and publish tender invitations.
- Allow contractors to submit tender proposals.
- Maintain tender submission records.
- Perform technical and financial tender evaluation.
- Support contractor selection.

### 6. Contract & Variation Management
- Maintain project contract details.
- Track contract-related documents.
- Record variations and changes in project scope.
- Monitor contract-related cost changes.

### 7. Labour Management

The Labour Management Module handles construction-site workforce administration.

**Labour Registration**
- Add new labourers to the system.
- Maintain labour name and contact information.
- Store labour category and daily wage.
- Assign labourers to specific construction projects.
- Maintain individual labour records.

**Daily Attendance Tracking**
- Record daily attendance for each labourer.
- Support three attendance statuses:
  - Present
  - Absent
  - Half-day
- View attendance records by date.
- Track attendance project-wise.
- Maintain individual attendance history.

**Automatic Wage Calculation**

Labour earnings are calculated using the recorded attendance and predefined daily wage.

Example:

| Attendance | Wage Calculation |
|---|---|
| Present | Full daily wage |
| Absent | ₹0 |
| Half-day | 50% of daily wage |

**Example:**

If a labourer's daily wage is ₹800:

- Present: ₹800
- Absent: ₹0
- Half-day: ₹400

The system calculates the total earnings based on the attendance records.

### 8. Labour Payment Management

This module maintains transparent payment records for every labourer.

**Features:**
- Record payments made to labourers.
- Support full and partial payments.
- Calculate outstanding balances.
- Maintain individual payment history.
- Track project-wise labour expenses.

**Payment Statuses:**

| Status | Description |
|---|---|
| Paid | Total calculated earnings have been paid. |
| Partially Paid | A portion of the earnings has been paid. |
| Pending | Payment is still outstanding. |

**Example:**

Suppose a labourer's total earnings are ₹12,000.

| Description | Amount |
|---|---:|
| Total Earnings | ₹12,000 |
| Amount Paid | ₹7,000 |
| Pending Balance | ₹5,000 |
| Payment Status | Partially Paid |

The system updates the payment status based on the amount paid and outstanding balance.

### 9. Document Management
- Maintain project-related documents.
- Organize tender and contract documents.
- Store relevant project records.

### 10. Reports & Financial Monitoring
- Generate project-wise expense reports.
- Monitor labour attendance and earnings.
- Track pending and completed payments.
- Review budget and cost information.
- Maintain financial transaction records.

### 11. Audit Logs
- Maintain records of important user activities.
- Track important financial transactions.
- Improve accountability and traceability.

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| Python | Backend programming |
| FastAPI | REST API development |
| React.js | Frontend development |
| Tailwind CSS | Frontend styling |
| PostgreSQL | Relational database |
| SQLAlchemy | ORM and database interaction |
| Alembic | Database migrations |
| JWT | Authentication |
| Git & GitHub | Version control |

## 🏛️ Proposed System Architecture

```text
                 BUILDWISE
                     |
          +----------+----------+
          |                     |
       Frontend              Backend
       React.js               FastAPI
       Tailwind CSS              |
                            API Routes
                                |
                         Authentication
                            (JWT/RBAC)
                                |
                         Business Logic
                                |
                            SQLAlchemy
                                |
                            PostgreSQL
                                |
                       Database Management
                           (Alembic)
```

## 📂 Proposed Project Structure

```text
BuildWise/
│
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── database/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── repositories/
│   │   ├── core/
│   │   └── utils/
│   │
│   ├── alembic/
│   ├── tests/
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── hooks/
│   │   └── assets/
│   │
│   └── package.json
│
├── docs/
│
├── .gitignore
└── README.md
```

*Note: This is a suggested structure. Adapt it to the actual folders and files in your repository.*

## ⚙️ Installation & Setup

### Prerequisites

Make sure the following are installed:

- Python 3.10+
- Node.js and npm
- PostgreSQL
- Git

### 1. Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd BuildWise
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate the virtual environment on Windows:

```bash
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

### 3. Environment Configuration

Create a `.env` file inside the backend directory.

Configure the required environment variables:

```env
DATABASE_URL=postgresql://username:password@localhost:5432/buildwise
SECRET_KEY=your_secret_key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
```

Use your own local database credentials and a secure secret key. Never commit your actual `.env` file to GitHub.

### 4. Database Migration

Run Alembic migrations after configuring the database:

```bash
alembic upgrade head
```

### 5. Start the Backend Server

```bash
uvicorn app.main:app --reload
```

Open the FastAPI Swagger documentation:

```text
http://127.0.0.1:8000/docs
```

### 6. Frontend Setup

Open another terminal:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the frontend development server:

```bash
npm run dev
```

*These commands assume the project uses the proposed directory structure and standard React/Vite setup. Adjust them to your actual configuration.*

---

## 🔐 Security Features

- JWT-based authentication.
- Role-Based Access Control.
- Protected API endpoints.
- Secure password handling.
- Environment-based configuration.
- Audit logging for important activities.

## 📊 Expected Outcomes

BuildWise aims to:

- Reduce manual construction management work.
- Improve labour attendance accuracy.
- Automate labour wage calculations.
- Maintain transparent payment records.
- Reduce payment tracking errors.
- Improve project budget monitoring.
- Simplify tender and contractor management.
- Provide centralized access to project information.

## 🔮 Future Enhancements

- Real-time project progress dashboard.
- Automated payment notifications.
- Labour attendance through QR code.
- Material stock and inventory management.
- Advanced project analytics.
- PDF and Excel report exports.
- Mobile-friendly construction site dashboard.

## 👩‍💻 Project Status

**Development Status:** In Development

BuildWise is being designed as a modular construction management system. The modules will be developed and integrated incrementally.

## 🤝 Contribution

Contributions, suggestions and improvements are welcome.

1. Fork the repository.
2. Create a new feature branch.
3. Commit your changes.
4. Push the branch.
5. Submit a Pull Request.

## 📄 License

This project is currently developed for educational and portfolio purposes. A formal license can be added when the project is ready for distribution.

---

**BuildWise – Building Smarter, Managing Better.** 🏗️
