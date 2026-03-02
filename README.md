# Vetstoria EU Clinics Dashboard

A full-stack web application designed to track and manage the real-time open/closed status of European veterinary clinics. It specifically processes the clinic opening hours across diverse EU timezones and calculates their current status relative to the Sri Lanka timezone (`Asia/Colombo`), making it an ideal internal dashboard for support and operational teams.

## 📸 Application Preview

![Dashboard Preview](./assets/dashboard_preview.png)

## 🚀 Features

- **Real-Time Status Tracking:** Automatically calculates whether an EU clinic is currently Open or Closed based on its specific timezone and opening hours relative to the present time.
- **Timezone Awareness:** Uses `moment-timezone` to handle complex conversions between local European times and Sri Lanka time (SLT).
- **Filtering System:** Easily toggle between viewing "All Clinics", "Open Clinics", and "Closed Clinics".
- **Clinic Management (CRUD):** Admin API endpoints to Add, Update, and Delete clinic information.
- **Seeding/Migration:** Includes built-in scripts to auto-seed the database (via MongoDB Memory Server or a standard MongoDB instance/Postgres migration).
- **Modern UI:** Built with React, Tailwind CSS, and Framer Motion for a responsive and smooth user experience.

## 🛠 Tech Stack

### Frontend
- **Framework:** React 18 with Vite
- **Styling:** Tailwind CSS, `clsx`, `tailwind-merge`
- **Animations:** Framer Motion
- **Icons:** Lucide React

### Backend
- **Framework:** Node.js, Express.js
- **Database:** MongoDB (using `mongoose` and `mongodb-memory-server` for flexible dev environments)
- **Date/Time:** `moment-timezone`
- **Security & Logging:** `cors`, `helmet`, `morgan`

## 📂 Project Structure

```bash
📦 EU Dashboard
 ┣ 📂 backend       # Node.js/Express API server
 ┃ ┣ 📂 src         # Controllers, Models, Routes, Scripts (Migrate/Seed)
 ┃ ┣ 📜 package.json
 ┃ ┗ 📜 .env        # Environment variables
 ┣ 📂 frontend      # React/Vite UI
 ┃ ┣ 📂 src         # React components, pages, utils
 ┃ ┣ 📜 package.json
 ┃ ┗ 📜 index.html
 ┗ 📜 README.md
```

## ⚙️ Setup and Installation

### Prerequisites
- [Node.js](https://nodejs.org/) (v16+)
- npm or yarn

### 1. Clone the Repository
```bash
git clone <repository_url>
cd "EU Dashboard"
```

### 2. Backend Setup
```bash
cd backend
npm install
```
- **Environment Variables:**
  Create a `.env` file in the `backend` directory (if not already present) and configure the essential variables like `PORT` and database connection strings.
- **Run the backend:**
  ```bash
  # Starts server with Nodemon on port 5000
  npm run dev
  ```

### 3. Frontend Setup
```bash
cd ../frontend
npm install
```
- **Run the frontend:**
  ```bash
  # Starts Vite development server
  npm run dev
  ```

## 🔌 API Endpoints
The backend server runs locally on `http://localhost:5000` by default. 

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Server health check endpoint |
| `GET` | `/api/clinics` | Fetch all clinics. Supports `?status=open` or `?status=closed` |
| `POST` | `/api/clinics` | Create a new clinic entry |
| `PUT` | `/api/clinics/:id` | Update an existing clinic by ID |
| `DELETE` | `/api/clinics/:id` | Delete a clinic by ID |

## 🧪 Database Seeding
To initialize the database with preliminary clinic data for development and testing, you can use the built-in seed scripts in the `backend`.

```bash
cd backend
npm run seed-mongo
# OR
npm run migrate
```
This populates the instances based on the schemas configured under `backend/src/models`.
