# MedCore — Pharmacy Management System

A full-stack **Pharmacy Management System** built with **React (Vite + Bootstrap 5)**, **FastAPI (Python)**, and **Neon PostgreSQL**. Designed around clean Human-Computer Interaction (HCI) principles, mobile-first responsiveness, and the complete five-stage retail pharmacy workflow (**SP1–SP5**).

## <p align="center">
  <img src="assets/banner.png" alt="MedCore Pharmacy Management System" width="100%" />
</p>

---

## Features

### Public Pages

- **Home / Hero Page:** Modern retail pharmacy overview with clinical photography and quick access to core workflows.
- **Sign Up & Sign In:** Role-based accounts (`Administrator`, `Pharmacist`, `Cashier`) secured with PBKDF2-SHA256 password hashing and JWT authentication.
- **Forgot Password (OTP):** Two-step email verification using a 6-digit OTP sent via Gmail SMTP.
- **Contact Us:** Saves customer/support messages to PostgreSQL and sends real-time email notifications.

### Core Pharmacy Workflows (SP1–SP5)

1. **SP1 — Stock & Expiry Verification (FEFO):** Real-time medicine search by name, generic salt, or SKU; automatic First-Expired, First-Out (FEFO) batch ordering; generic alternative suggestions; 1-click expired batch quarantine; unavailable medicine logging; and direct 1-click handoff to POS billing.
2. **SP2 — Sales & Billing (POS):** Point-of-sale cart with automatic subtotal, discount, and tax calculation; Cash, Card, and QR payment modes; automatic FEFO stock deduction; and printable itemized invoices.
3. **SP3 — Low Stock & Near-Expiry Monitor:** Live dual-panel watchlist flagging expired batches, <=30-day critical batches, <=60-day near-expiry batches, and low-stock items below reorder thresholds.
4. **SP4 — Purchase & Supplier Orders:** Approved supplier directory, Purchase Order creation, overdue delivery follow-ups, shipment inspection, defective return claims, and automatic inventory batch replenishment.
5. **SP5 — Business Reports:** Filterable Sales, Purchases, Inventory Valuation, and Batch Expiry reports with empty-period validation, 1-click **CSV export**, and **Print / Save PDF**.

---

## Tech Stack

| Layer             | Technology                                                    |
| :---------------- | :------------------------------------------------------------ |
| **Frontend**      | React 18, Vite, React Router v6, Bootstrap 5, Bootstrap Icons |
| **Backend**       | FastAPI, Uvicorn, SQLAlchemy 2.0, Pydantic, Python-JOSE (JWT) |
| **Database**      | PostgreSQL (Neon Cloud Serverless)                            |
| **Email Service** | Gmail SMTP (`smtplib` with STARTTLS App Password)             |

---

## Project Structure

```text
Web/
├── frontend/                  # React + Vite + Bootstrap 5 UI
│   ├── public/images/         # Hero and inventory pharmacy photos
│   ├── src/
│   │   ├── components/        # PublicNavbar, AppLayout (responsive sidebar)
│   │   ├── context/           # AuthContext + shared POS cart
│   │   ├── pages/             # Home, Login, Signup, ForgotPassword, Contact,
│   │   │                      # Dashboard, Stock (SP1), Billing (SP2),
│   │   │                      # Monitoring (SP3), Purchases (SP4), Reports (SP5)
│   │   ├── api.js             # Authenticated REST client
│   │   └── App.jsx            # Routing & protected routes
│   ├── .env                   # VITE_API_URL
│   └── package.json
├── backend/                   # FastAPI + SQLAlchemy + Neon PostgreSQL
│   ├── app/
│   │   ├── routers/           # auth.py & pharmacy.py endpoints
│   │   ├── database.py        # PostgreSQL engine & session
│   │   ├── models.py          # 10 relational database tables
│   │   ├── auth_utils.py      # JWT & PBKDF2 password hashing
│   │   ├── email_utils.py     # Gmail SMTP OTP & contact mailer
│   │   ├── seed.py            # Auto-seeds demo users, medicines, suppliers, POs
│   │   └── main.py            # FastAPI entrypoint & CORS
│   ├── .env.example           # Environment variables template
│   └── requirements.txt
├── .gitignore
└── README.md
```

---

## Getting Started (Local Setup)

### 1. Backend Setup (FastAPI + PostgreSQL)

```bash
cd backend
pip install -r requirements.txt
```

Create `backend/.env` (copy from `backend/.env.example`) and configure your `DATABASE_URL`, `JWT_SECRET`, `SMTP_EMAIL`, and `SMTP_PASSWORD`.

Start the FastAPI server (automatically creates tables and seeds sample data in PostgreSQL on first run):

```bash
uvicorn app.main:app --reload --port 8000
```

- API Base URL: `http://localhost:8000`
- Interactive Swagger Docs: `http://localhost:8000/docs`

### 2. Frontend Setup (React + Vite)

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

- Frontend URL: `http://localhost:5173`

---

## Demo Accounts (Pre-Seeded)

| Role                      | Email                     | Password     |
| :------------------------ | :------------------------ | :----------- |
| **Administrator / Owner** | `admin@pharmacy.com`      | `admin123`   |
| **Pharmacist**            | `pharmacist@pharmacy.com` | `pharma123`  |
| **Sales Staff / Cashier** | `cashier@pharmacy.com`    | `cashier123` |

---

## Group Members (Department of Software Engineering, PUCIT)

1. **Muhammad Talha** — `BSEF23M523` (SP1: Check Stock and Expiry)
2. **Muhammad Haseeb** — `BSEF23M524` (SP2: Process Sale and Billing)
3. **Abdullah** — `BSEF23M526` (SP3: Monitor Low Stock and Near-Expiry)
4. **Muhammad Zubair** — `BSEF23M546` (SP4: Manage Purchase and Supplier Order)
5. **Muhammad Usman Tariq** — `BSEF23M542` (SP5: Generate Business Reports)
