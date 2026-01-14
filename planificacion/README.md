# NutriTrack Backend API

Backend REST API for NutriTrack MVP built with Node.js, Express, TypeScript, and Prisma.

## Setup

### Prerequisites

- Node.js 18+ 
- PostgreSQL 14+
- npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your database URL and JWT secret
```

3. Set up the database:
```bash
# Generate Prisma client
npm run prisma:generate

# Run migrations
npm run prisma:migrate
```

4. Start the development server:
```bash
npm run dev
```

The server will run on `http://localhost:3001` by default.

## API Endpoints

All endpoints are prefixed with `/api/v1`.

### Authentication
- `POST /auth/google` - Authenticate with Google OAuth
- `GET /auth/me` - Get current user
- `POST /auth/logout` - Logout

### Onboarding
- `PATCH /users/me/role` - Set user role (PATIENT or NUTRITIONIST)
- `POST /patients` - Create patient profile
- `POST /patients/me/link-nutritionist` - Link patient to nutritionist

### Patient Dashboard
- `GET /patients/me/dashboard` - Get patient dashboard data

### Patient Data Entry
- `POST /patients/me/weight-records` - Record weight
- `POST /patients/me/physical-activities` - Record physical activity
- `POST /patients/me/meal-photos` - Upload meal photos

### Recommendations
- `GET /patients/me/recommendations` - Get patient recommendations
- `PATCH /patients/me/recommendations/:id/read` - Mark recommendation as read

### Nutritionist
- `GET /nutritionists/me/patients` - Get nutritionist's patients list
- `GET /patients/:patientId` - Get patient details (nutritionist only)
- `PUT /patients/:patientId/calorie-entries` - Create/update calorie entry (nutritionist only)
- `POST /patients/:patientId/recommendations` - Create recommendation (nutritionist only)

## Project Structure

```
backend/
├── src/
│   ├── middleware/       # Auth and error middleware
│   ├── routes/           # API route handlers
│   ├── utils/            # Utilities (Prisma, JWT, validators)
│   └── server.ts         # Express app entry point
├── prisma/
│   └── schema.prisma    # Database schema
└── package.json
```

## Environment Variables

- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Secret key for JWT tokens
- `JWT_EXPIRES_IN` - JWT expiration time (default: 7d)
- `PORT` - Server port (default: 3001)
- `UPLOAD_DIR` - Directory for uploaded files (default: ./uploads/comidas)
- `MAX_FILE_SIZE` - Max file size in bytes (default: 5242880 = 5MB)

## Database

The project uses Prisma as the ORM. To make changes to the schema:

1. Edit `prisma/schema.prisma`
2. Create a migration: `npm run prisma:migrate`
3. Generate Prisma client: `npm run prisma:generate`

## Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run prisma:generate` - Generate Prisma client
- `npm run prisma:migrate` - Run database migrations
- `npm run prisma:studio` - Open Prisma Studio

