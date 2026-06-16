# VoxAcademia: AI-Powered Student Sentiment Dashboard

VoxAcademia is a modern, high-fidelity web application designed to empower student voices and assist academic institutions in monitoring, analyzing, and resolving student feedback. By combining a **Spring Boot 3 + Java 17** backend with a **React 19 + Vite** frontend, VoxAcademia automatically analyzes student feedback using the **Google Gemini API** (with a robust rule-based fallback system) to classify sentiment and trigger resolution workflows.

---

## 🌟 Key Features

### 1. Multi-Role Ecosystem
*   **Student Portal**: Submit anonymous or public feedback regarding specific subjects, academic courses, or campus facilities (Library, Cafeteria, Laboratories, Hostels, etc.). Track the real-time resolution status of submitted feedback.
*   **Faculty Dashboard**: View feedback assigned to them, check performance analytics, and resolve issues by adding official resolution notes.
*   **Admin Command Center**: Complete system orchestration. View comprehensive institutional statistics, register/manage departments, academic years, subjects, and faculty. Assign specific faculty members as "Facility In-Charge" for various campus amenities.

### 2. AI-Powered Sentiment Analysis
*   **Intelligent Classification**: Automatically classifies student feedback into **POSITIVE**, **NEUTRAL**, or **NEGATIVE** sentiment with high-confidence metrics.
*   **Gemini integration**: Connects with the Google Gemini API to write contextual analysis summaries explaining why the feedback was classified as such.
*   **Intelligent Fallback**: If the Gemini API key is unconfigured, the system seamlessly falls back to a highly customized, negation-aware keyword/phrase rule engine.

### 3. Resolution Workflow & Facility Management
*   **Facility Assignment**: Admins can delegate campus facility feedback to specific faculty members (e.g., Library In-Charge, Cafeteria In-Charge).
*   **Status Tracking**: Feedback transitions through `PENDING` ➔ `IN_PROGRESS` ➔ `RESOLVED` / `DISMISSED` states.
*   **Resolution Notes**: Closing feedback requires faculty to document resolution actions, which are instantly communicated back to the submitting student.
*   **Real-time Notifications**: Automated in-app notifications alert admins of critical negative feedback and notify students when action is taken on their concerns.

---

## 🛠 Tech Stack

### Backend
*   **Framework**: Spring Boot 3.3.0
*   **Language**: Java 17
*   **Database**: MySQL 8.x
*   **ORM / Data Access**: Spring Data JPA + Hibernate
*   **API Client**: RestTemplate (integrating Gemini REST endpoints)
*   **Build Tool**: Gradle

### Frontend
*   **Build Tool & Dev Server**: Vite
*   **Framework**: React 19 (Hooks, Contexts)
*   **Styling**: Modern CSS System (Variables, HSL-tailored Color Palettes, Glassmorphism, Micro-animations)
*   **Charts & Visualizations**: Recharts
*   **Icon Library**: Lucide React

---

## 📂 Project Architecture

```
Student Sentiment Dashboard/
│
├── src/main/java/com/example/demo/
│   ├── config/             # CORS configuration
│   ├── controller/         # REST Controllers (Auth, Feedback, Dashboard, etc.)
│   ├── loader/             # DatabaseSeeder for mock data and AI re-evaluation
│   ├── model/              # JPA Entities (User, Feedback, SentimentResult, etc.)
│   ├── repository/         # Spring Data JPA repositories
│   └── service/            # Core Business Logic & Gemini Sentiment API Service
│
├── src/main/resources/
│   └── application.properties # Server port, MySQL connection, and Gemini API key
│
└── frontend/
    ├── public/             # Static Assets
    ├── src/
    │   ├── components/     # High-fidelity dashboard views (Admin, Faculty, Student)
    │   ├── App.jsx         # Application routing and state entrypoint
    │   └── index.css       # Core design system (HSL tokens, themes, layout rules)
    └── package.json        # Frontend NPM configuration
```

---

## 🚀 Getting Started

### Prerequisites
*   **Java**: JDK 17 or higher installed.
*   **Node.js**: v18 or higher with NPM.
*   **MySQL**: Running MySQL instance with a database user.

### Step 1: Clone and Configure Database
1. Create a MySQL database named `sentiment_dashboard_db`.
2. Open `src/main/resources/application.properties` and edit the connection credentials if necessary:
   ```properties
   spring.datasource.url=jdbc:mysql://localhost:3306/sentiment_dashboard_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true
   spring.datasource.username=your_mysql_username
   spring.datasource.password=your_mysql_password
   ```
3. *(Optional)* Provide your Google Gemini API key to enable AI-powered sentiment summaries:
   ```properties
   gemini.api.key=YOUR_GEMINI_API_KEY
   ```

### Step 2: Start the Backend (Spring Boot)
In the root directory of the project, run:
```bash
./gradlew bootRun
```
*The API server will launch at `http://localhost:8080`.*

### Step 3: Start the Frontend (Vite)
Navigate to the frontend folder, install dependencies, and start the development server:
```bash
cd frontend
npm install
npm run dev
```
*The frontend development server will launch at `http://localhost:5173`.*

---

## 🔑 Demo Access Credentials

The database seeder automatically initializes the system with default accounts if the database is clean. Use the credentials below to log in:

| Role | Username | Password | Purpose |
| :--- | :--- | :--- | :--- |
| **System Admin** | `admin` | `admin123` | Control campus configurations, view analytics, assign facilities. |
| **Faculty In-Charge** | `teacher` | `Faculty@123` | View assigned department/facility feedback and log resolutions. |
| **Student** | `user` | `User@123` | Submit feedbacks (anonymous/public) and track resolution progress. |
