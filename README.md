# Incident Tracker

A full-stack incident management application designed to help engineering teams create, browse, and manage production incidents. This application was built as a screening assignment to demonstrate full-stack capabilities including frontend engineering, backend API design, and database management.

## 🚀 Features
* **Incident Management:** Create, read, update, and manage incidents.
* **Server-Side Pagination:** Efficiently handles large datasets by loading data in chunks.
* **Advanced Filtering:** Filter incidents by Status (Open, Mitigated, Resolved) and Severity (SEV1-SEV4).
* **Search:** Debounced search functionality to find incidents by title or description.
* **Sorting:** Sort incidents by various fields (e.g., Severity, Status, Created Date).
* **Data Persistence:** Uses a local SQLite database that automatically seeds with 200+ records for testing.

---

## 🛠 Tech Stack
* **Frontend:** React.js (Vite), CSS3
* **Backend:** Node.js, Express.js
* **Database:** SQLite (Embedded)
* **HTTP Client:** Axios

---

## ⚙️ Setup & Run Instructions

### Prerequisites
* Node.js installed on your machine.

### 1. Start the Backend
The backend runs on port 5000 (default) or the system-defined port and handles API requests and database operations.

```bash
cd backend
npm install

node server.js
