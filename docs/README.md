# Backend Documentation

This repository contains comprehensive documentation for the React Native Backend API. The backend is built with Next.js, TypeScript, and includes advanced features like API Gateway, authentication, rate limiting, and more.

## 📚 Documentation Structure

### Core Documentation
- [**API Reference**](./api/README.md) - Complete API endpoint documentation
- [**Architecture Guide**](./architecture/README.md) - System architecture and design patterns
- [**Authentication Guide**](./auth/README.md) - Authentication and authorization
- [**Database Schema**](./database/README.md) - Database design and relationships
- [**Deployment Guide**](./deployment/README.md) - Production deployment instructions

### Development Documentation
- [**Development Setup**](./development/README.md) - Local development environment
- [**Testing Guide**](./testing/README.md) - Testing strategies and best practices
- [**Contributing Guide**](./contributing/README.md) - How to contribute to the project
- [**Troubleshooting**](./troubleshooting/README.md) - Common issues and solutions

### API Documentation
- [**Authentication Endpoints**](./api/auth.md) - Login, registration, password reset
- [**Account Management**](./api/account.md) - User profile and account operations
- [**Email Management**](./api/email.md) - Email verification and management
- [**Gateway Endpoints**](./api/gateway.md) - API Gateway specific endpoints

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- PostgreSQL 14+
- Redis 6+
- Docker (optional)

### Installation
```bash
# Clone the repository
git clone <repository-url>
cd backend

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local

# Run database migrations
npm run db:migrate

# Start development server
npm run dev
```

### Testing
```bash
# Run all tests
npm test

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch
```

## 🏗️ Architecture Overview

The backend follows a microservices-inspired architecture with the following key components:

- **API Gateway**: Central entry point with middleware chain
- **Authentication Service**: JWT-based auth with 2FA support
- **User Management**: Profile and account operations
- **Email Service**: Verification and notification system
- **Database Layer**: PostgreSQL with Prisma ORM
- **Caching Layer**: Redis for session and rate limiting

## 🔧 Key Features

- **Advanced Authentication**: JWT tokens, 2FA, WebAuthn, Google OAuth
- **API Gateway**: Load balancing, circuit breaker, rate limiting
- **Security**: CORS, security headers, input validation
- **Monitoring**: Request logging, error tracking with Sentry
- **Testing**: Comprehensive test suite with 80%+ coverage
- **Documentation**: Auto-generated API docs and guides

## 📊 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login/password` - Password login
- `POST /api/auth/login/passkey` - WebAuthn login
- `POST /api/auth/logout` - User logout
- `POST /api/auth/refresh` - Token refresh

### Account Management
- `GET /api/account/me` - Get user profile
- `PUT /api/account/me` - Update user profile
- `POST /api/account/emails/add` - Add email address
- `POST /api/account/emails/verify` - Verify email address

### Gateway
- `GET /api/gateway/info` - Gateway information
- `GET /api/gateway/stats` - Gateway statistics
- `GET /api/health` - Health check

## 🛡️ Security Features

- **Rate Limiting**: Configurable per-endpoint limits
- **CORS Protection**: Configurable origin restrictions
- **Input Validation**: Zod schema validation
- **SQL Injection Protection**: Prisma ORM with parameterized queries
- **XSS Protection**: Content Security Policy headers
- **CSRF Protection**: SameSite cookie attributes

## 📈 Monitoring & Observability

- **Request Logging**: Structured JSON logs
- **Error Tracking**: Sentry integration
- **Performance Metrics**: Response time tracking
- **Health Checks**: Service availability monitoring
- **Circuit Breaker**: Automatic failure detection

## 🧪 Testing Strategy

The project includes comprehensive testing at multiple levels:

- **Unit Tests**: Individual function testing
- **Integration Tests**: API endpoint testing
- **Middleware Tests**: Middleware chain testing
- **Gateway Tests**: API Gateway functionality
- **Database Tests**: Data persistence testing

### Test Coverage Goals

- **Statements**: 80%+ coverage**
- **Branches**: 80%+ coverage**
- **Functions**: 80%+ coverage**
- **Lines**: 80%+ coverage**

## 🚀 Deployment

### Production Deployment
```bash
# Build the application
npm run build

# Start production server
npm start

# Using Docker
docker build -t backend .
docker run -p 3000:3000 backend
```

### Environment Variables
See [Environment Configuration](./deployment/environment.md) for complete list of required environment variables.

## 📝 Contributing

1. Fork the repository
2. Create a feature branch
3. Write tests for new functionality
4. Ensure all tests pass
5. Submit a pull request

See [Contributing Guide](./contributing/README.md) for detailed instructions.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](../LICENSE) file for details.

## 🆘 Support

- **Documentation**: Check the relevant documentation files
- **Issues**: Create a GitHub issue for bugs or feature requests
- **Discussions**: Use GitHub Discussions for questions
- **Troubleshooting**: See [Troubleshooting Guide](./troubleshooting/README.md)

## 🔗 Related Links

- [Frontend Repository](../frontend/README.md)
- [API Documentation](./api/README.md)
- [Deployment Guide](./deployment/README.md)
- [Testing Guide](./testing/README.md)
