# AdaptIT – Clinic & Appointment Management (Expo + React Native)

AdaptIT is a cross-platform healthcare management app built with **React Native** and **Expo**, running on **Android, iOS, and Web** from a single codebase.

It streamlines daily clinic operations by managing **doctors, patients, appointments, encounters, receptionists, services, doctor sessions, and revenue reports** in one unified interface.

---

## 📋 Table of Contents

- [Features](#-features)
  - [Dashboard](#dashboard)
  - [Appointments](#appointments)
  - [Encounters](#encounters)
  - [Patients](#patients)
  - [Doctors](#doctors)
  - [Receptionists](#receptionists)
  - [Services](#services)
  - [Doctor Sessions](#doctor-sessions)
  - [Reports](#reports)
- [Technology Stack](#-technology-stack)
- [Getting Started](#-getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Run on Android Emulator](#run-on-android-emulator)
  - [Run on Web](#run-on-web)
- [Login Credentials](#-login-credentials)
- [Project Structure](#-project-structure)
- [Development Notes](#-development-notes)
- [Screenshots](#-screenshots)
- [Author](#-author)

---

## ✅ Features

### Dashboard

- High-level summary cards:
  - **Total Patients**
  - **Total Doctors**
  - **Total Appointments**
  - **Total Revenue (CAD)**
- “Latest Appointments” list with:
  - Patient name
  - Doctor
  - Date, service, and status
- Weekly appointments graph with **Weekly / Monthly** toggle.
- Clean web-like layout implemented in React Native Web via Expo.

---

### Appointments

- Tabbed filters: **All**, **Upcoming**, **Past**
- Filter panel with an **Apply Filters** button.
- Appointment table with:
  - Patient name
  - Services
  - Charges
  - Payment mode
  - Status
  - Actions
- Actions:
  - **Add appointment** (opens appointment creation flow)
  - **Import data** (bulk import placeholder for CSV/JSON style workflows)
- Designed to show real-time and upcoming schedules clearly.

---

### Encounters

#### Encounter List

- Tabular view of all encounters:
  - ID, Doctor, Clinic, Patient, Date, Status, Action
- Action buttons for:
  - Editing an encounter
  - Deleting an encounter
- Status shown as **Active / Inactive** with colored pill tags.
- Search and filter by ID using a top search bar.
- **Import data** & **Add encounter** buttons for data loading and manual entry.

#### Encounter Templates

- List of reusable encounter templates:
  - Columns: **ID**, **Template Name**, **Action**
- Back button to return to the Encounters main screen.
- “Add Encounter Template” button to create new templates.
- Each row rendered as a card in mobile view (for better readability and tap targets).

---

### Patients

- Patients List table:
  - ID, Name, Clinic, Email, Mobile, Registered On, Status, Action
- Toggle switch for **Active / Inactive** status per patient.
- Actions:
  - Edit patient details
  - Delete patient
- **Import data** and **Add patient** buttons for seeding and manual registration.
- Search by **ID** (with dropdown key selection and text query).

---

### Doctors

- Doctors List table:
  - ID, Name, Clinic, Email, Mobile, Specialization, Status, Action
- Status toggle (Active / Inactive).
- Actions:
  - Edit doctor profile
  - Delete doctor
- **Import data** and **Add doctor** buttons for easy onboarding.
- Supports multiple clinics and specializations (e.g., Cardiology, Dermatology, Pediatrics, etc.).

---

### Receptionists

- Receptionists List with:
  - ID, Name, Clinic Name, Email, Mobile No, Status, Action
- Top search bar to filter by ID, name, email, or status.
- Inline text filters in header row:
  - Filter by name, clinic, email, mobile, and status.
- Actions for editing and deleting receptionist records.
- **Import data** and **Add receptionist** buttons.

---

### Services

- Service List table:
  - ID, Service ID, Name, Clinic Name, Doctor, Charges, Duration, Category, Status, Action
- Status toggle per service (Active / Inactive).
- Examples: Telemed services, consultations, dermatology checks, etc.
- Top search bar for ID, doctor, name, category, price, and status.
- Actions:
  - Edit service configuration
  - Delete service
- **Import data** and **Add Service** buttons.

---

### Doctor Sessions

- Manage doctor availability across weekdays.
- Global search bar: *“Search table (doctor / clinic / days)”*
- Filters:
  - **Find doctor** (dropdown)
  - **Filter days** (dropdown – All / specific weekday)
- “Doctor Session” creation button to add new availability rules.
- Designed to show session rows once data is added.

---

### Reports

- Interactive reports page with multiple filters:
  - Select doctor
  - Filter By (e.g., Yearly)
  - Year (e.g., 2025)
- Revenue visualization:
  - **Clinic Revenue (Overall)** – total amount in CAD
  - **Clinic Revenue (Detail)** – chart with month-wise revenue
- Chart design inspired by modern analytics dashboards, rendered using React Native Web chart components.

---

## 🧰 Technology Stack

- **Framework:** React Native
- **Runtime & Tooling:** Expo, Expo Dev Client
- **Routing:** Expo Router (file-based routing)
- **Language:** TypeScript / JavaScript
- **UI:** Custom React Native components, responsive web-style layout
- **State Management:** React hooks & context providers
- **Data (Demo/Seed):** Local JSON files under `assets/data` (patients, doctors, services, etc.)
- **Platforms:**
  - Android (emulator & device)
  - iOS (via Expo, when configured)
  - Web (React Native Web through Expo)

---

## 🚀 Getting Started

## Initial Setup

### I recommend that you use a Mac 💻, if possible, to build the iOS version of the app.

1. Install the latest LTS node from the [official site](https://nodejs.org/en/download/package-manager)
   - If you are on Windows, I recommend to use the prebuilt installer option.
   
2. [Setup your environment for expo development](https://docs.expo.dev/get-started/set-up-your-environment/?mode=development-build&platform=android&device=simulated&buildEnv=local) make sure to use the development build option and turn off the 'Build with Expo Application Services (EAS)' option.


### Installation

# Install dependencies
npm install

### Run on Android Emulator From the project root:

npm run android

### Run on Web From the project root:
npm start 
Then press `w` to open in web browser.

### Run on iOS Simulator From the project root(Mac only):
npm run ios



