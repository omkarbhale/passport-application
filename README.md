# Passport Application Experience

A modern, user-friendly passport application web experience built with React + TypeScript + TailwindCSS and Express.js + Prisma.

## Features

- **Simplified Application Process**: 5-step guided form with progress indicators
- **Autosave**: Automatically saves your progress as you fill the form
- **Document Upload**: Upload and manage required documents digitally
- **Appointment Booking**: Schedule appointments at nearby passport centers
- **Status Tracking**: Track your application status from dashboard
- **Export**: Download your application as PDF or get appointment receipts

## Tech Stack

| Layer | Technology |
|-------|-------------|
| Frontend | React 18, TypeScript, Vite, TailwindCSS |
| Backend | Express.js, Node.js |
| Database | SQLite with Prisma ORM |
| Authentication | JWT tokens |

## Project Structure

```
passport-application/
├── frontend/          # React + TypeScript frontend
│   ├── src/
│   │   ├── components/   # UI components
│   │   ├── pages/       # Page components
│   │   ├── contexts/    # React contexts
│   │   ├── services/    # API services
│   │   └── types/       # TypeScript types
│   └── ...
├── backend/           # Express.js API
│   ├── src/
│   │   ├── routes/      # API routes
│   │   ├── middleware/   # Auth middleware
│   │   └── utils/       # Utilities
│   └── prisma/         # Database schema
└── README.md
```

## Setup Instructions

### Prerequisites

- Node.js 18+
- npm or yarn

### Backend Setup

1. Navigate to backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create `backend/.env` with a random `JWT_SECRET` (the server won't start without one):
   ```bash
   node -e "require('fs').appendFileSync('.env', 'JWT_SECRET=' + require('crypto').randomBytes(32).toString('hex') + '\n')"
   ```

4. Generate Prisma client and run migrations:
   ```bash
   npm run prisma:generate
   npm run prisma:migrate
   ```

5. Seed demo user (optional):
   ```bash
   npm run prisma:seed
   ```

6. Start the development server:
   ```bash
   npm run dev
   ```

The backend will run on `http://localhost:3001`

### Frontend Setup

1. Navigate to frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

The frontend will run on `http://localhost:5173`

### Running Both Services

You'll need two terminal windows:

**Terminal 1 (Backend):**
```bash
cd backend
npm run dev
```

**Terminal 2 (Frontend):**
```bash
cd frontend
npm run dev
```

## Demo Account

A demo user has been seeded for testing:

- **Email**: `hire-me@anshumat.org`
- **Password**: `HireMe@2025!`

## User Flow

1. **Sign Up / Login** → Create account or use demo credentials
2. **Onboarding** → Complete basic profile setup
3. **Dashboard** → View and manage applications
4. **New Application** → Fill 5-step form:
   - Step 1: Personal Details
   - Step 2: Family Details
   - Step 3: Address Details
   - Step 4: Document Upload
   - Step 5: Review & Submit
5. **Book Appointment** → Schedule visit to passport center
6. **Confirmation** → View submitted application, download PDF

## API Endpoints

### Authentication
- `POST /api/auth/register` - Create new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update profile

### Applications
- `GET /api/applications` - List user applications
- `POST /api/applications` - Create application
- `GET /api/applications/:id` - Get application details
- `PUT /api/applications/:id` - Update application (autosave)
- `PUT /api/applications/:id/submit` - Submit application
- `GET /api/applications/:id/export/pdf` - Download PDF

### Documents
- `POST /api/documents/upload/:applicationId` - Upload document
- `GET /api/documents/application/:applicationId` - List documents
- `GET /api/documents/:id/file` - Download document (owner only)
- `DELETE /api/documents/:id` - Delete document

### Appointments
- `GET /api/centers` - List passport centers
- `POST /api/appointments` - Book appointment
- `GET /api/appointments/:id/receipt` - Download receipt

## Design Decisions

1. **Autosave**: Implemented debounced save (2-second delay) to prevent excessive API calls while ensuring data isn't lost
2. **Progress Stepper**: Visual step indicator helps users understand where they are in the process
3. **Document Checklist**: Clear indication of required vs optional documents reduces confusion
4. **Toast Notifications**: Non-intrusive feedback for user actions
5. **Responsive Design**: Works on mobile and desktop devices

## License

MIT
