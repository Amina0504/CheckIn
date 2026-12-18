# Checkin HMS — Hotel Management System

> **“Every stay, seamlessly managed.”**

A full-stack **Hotel Management System (HMS)** built as a **Data Structures (DS)** group project, combining classic data structures and algorithms with a modern, responsive multi-page web interface, Dark/Light theme support, real-time analytics, and a Node.js + Microsoft SQL Server backend.

---

## Course & Submission Details

| Field | Details |
| :--- | :--- |
| **Course** | Data Structures (DS) |
| **Project Name** | Checkin HMS (Hotel Management System) |
| **Submitted To** | **Ma'am Laiba** |

### Group Members

| Name | Registration ID |
| :--- | :---: |
| **Amina Rafiq** | `1006` |
| **Anaya** | `1008` |
| **Huma** | `1024` |
| **Noor Fatima** | `1038` |
| **Sana Saeed** | `1041` |

---

## Key Features

- **Public Landing Page & Splash Screen:** Branded landing page (`frontend/landing.html`) with animated splash screen, hero section, DSA highlights, module showcase, and sign-in/sign-up redirects.
- **Real-Time SQL Authentication:** Staff signup and login (`frontend/signup.html`, `frontend/login.html`) backed by `Users` table in SQL Server using `crypto.scrypt` password hashing and HMAC-signed `HttpOnly` session cookies (with automatic offline demo fallback).
- **Analytics Dashboard:** Interactive **Chart.js** visualizations (Revenue Breakdown bar chart & Room Inventory doughnut chart), KPI cards, and a **Min-Heap Priority Attention Queue**.
- **Full Hotel Operations Modules:**
  - **Reservations:** Date-range availability checking, conflict prevention, creation, details, and cancellation.
  - **Rooms & Room Types:** Room status management (`Available`, `Occupied`, `Maintenance`) and pricing tiers.
  - **Guests:** Guest directory with masked CNIC privacy, profile view, and stay history.
  - **Dining & Services:** Meal catalogue, meal orders, hotel service catalogue, and service usage logging.
  - **Billing & Reports:** Automated bill calculation (room + meals + services), payment recording, printable invoices, and CSV report export.
  - **Staff & Organisation:** Staff directory, supervisor assignment with cycle detection, departments, positions, and managers.
- **Dark / Light Theme:** Persistent theme toggle across all pages and charts.

---

## Data Structures & Algorithms Implemented

All core DSA implementations are located in `frontend/assets/js/dsa.js`:

| Data Structure / Algorithm | Class / Function | Application in Checkin HMS | Time Complexity |
| :--- | :--- | :--- | :--- |
| **Prefix Trie** | `PrefixTrie` | Instant global topbar autocomplete for guests & rooms | $O(L)$ per lookup |
| **Interval Overlap Scheduler** | `IntervalScheduler` | Prevents double-bookings across reservation date ranges | $O(R + B)$ |
| **Min-Heap / Priority Queue** | `PriorityQueue` | Surfaces overdue bills, pending payments & maintenance rooms | $O(\log N)$ push/pop |
| **Directed Graph + DFS** | `OrgGraph` | Detects & blocks circular `Staff.SupervisorID` hierarchies | $O(V + E)$ |
| **Merge Sort** | `mergeSort` | Stable multi-column sorting for reservation tables | $O(N \log N)$ |
| **LRU Cache** | `LRUCache` | Caches recently viewed guest profiles | $O(1)$ get/set |

---

## Tech Stack

- **Frontend:** HTML5, Vanilla CSS3 (Custom Design System, Responsive Grid/Flexbox, Dark/Light Theme), Vanilla JavaScript (ES6+ Modules), Chart.js, Lucide Icons
- **Backend:** Node.js, Express.js, `mssql`, `helmet`, `cors`, `express-rate-limit`
- **Database:** Microsoft SQL Server (`HMS` database — 16 tables, 6 stored procedures, 3 optimized views, performance indexes)

---

## Project Structure

```text
Hotel_Management_System/
├── database/
│   └── hms_schema.sql          # SQL Server schema, indexes, views & stored procedures
├── backend/
│   ├── server.js               # Express REST API + SQL Auth + Error Mapper
│   ├── db.js                   # SQL Server connection pool
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── landing.html            # Public landing page with splash screen
│   ├── login.html              # Staff sign-in
│   ├── signup.html             # Staff registration
│   ├── index.html              # Analytics dashboard
│   ├── reservations/           # Reservation list, create, details
│   ├── rooms/                  # Room grid & room types
│   ├── guests/                 # Guest directory, create, profile
│   ├── dining/                 # Meal catalogue & orders
│   ├── services/               # Service catalogue & usage
│   ├── billing/                # Billing list & printable invoice
│   ├── reviews/                # Guest reviews
│   ├── staff/                  # Staff directory & supervisor graph
│   ├── organisation/           # Departments, positions & managers
│   ├── reports/                # Financial summary & CSV export
│   ├── settings/               # Local demo reset
│   └── assets/
│       ├── css/                # Modular design system (tokens, layout, components, etc.)
│       ├── js/                 # Core modules (dsa.js, api.js, store.js, theme.js, etc.)
│       ├── fonts/              # Custom font assets
│       └── images/             # Checkin logo
└── README.md
```

---

## Setup & Installation

### 1. Frontend (Quick Start — Local Demo Mode)
The frontend works out of the box even without SQL Server running (via automatic `localStorage` fallback):
1. Open `frontend/landing.html` using **VS Code Live Server** (or any static HTTP server).
2. Click **Sign Up** to create a new account, or **Log In** with the demo credentials:
   - **Username:** `manager`
   - **Password:** `checkin123`

### 2. Database & Backend (Full SQL Server Mode)
1. Open **SQL Server Management Studio (SSMS)** and execute `database/hms_schema.sql`.
2. Navigate to `backend/`, copy `.env.example` to `.env`, and update your SQL Server credentials.
3. Install dependencies and start the API:
   ```bash
   cd backend
   npm install
   npm start
   ```
4. The API will run on `http://localhost:3000/api` and the frontend will automatically switch from **Local Mode** to **Live Sync**.
