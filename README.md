# Next.js API Backend

A backend API service built with Next.js, Prisma, and SQLite.

## Features

- Authentication API endpoints using NextAuth.js
- SQLite database with Prisma ORM
- User management with roles (admin/user)
- Email verification and password reset functionality
- Dockerized deployment support

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

1. Clone the repository
2. Install dependencies:

```bash
npm install
```

3. Copy the example environment file and update it with your values:

```bash
cp .env.example .env
```

4. Run the development server:

```bash
npm run dev
```

The API will be available at http://localhost:3001

## API Endpoints

Visit `/api/endpoints` for a full list of available endpoints.

## Scripts

- `npm run dev` - Start the development server
- `npm run build` - Build for production
- `npm run start` - Start the production server
- `npm run promote-admin` - Promote a user to admin role
- `npm run list-users` - List all users
- `npm run health-check` - Check if the API is running

## Docker

Build and run with Docker:

```bash
# Build the Docker image
docker build -t backend-nextjs .

# Run the container
docker run -p 3001:3001 backend-nextjs
```

## License

MIT
