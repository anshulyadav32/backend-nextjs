# Contributing Guide

This guide provides comprehensive instructions for contributing to the React Native Backend project.

## 🤝 How to Contribute

### Getting Started

1. **Fork the Repository**
   - Click the "Fork" button on the GitHub repository page
   - Clone your fork locally:
   ```bash
   git clone https://github.com/your-username/backend.git
   cd backend
   ```

2. **Set Up Development Environment**
   ```bash
   # Install dependencies
   npm install
   
   # Set up environment variables
   cp .env.example .env.local
   
   # Set up database
   npm run db:migrate
   npm run db:seed
   ```

3. **Create a Branch**
   ```bash
   git checkout -b feature/your-feature-name
   # or
   git checkout -b fix/your-bug-fix
   ```

### Development Workflow

#### 1. Make Changes
- Write your code following the project's coding standards
- Add tests for new functionality
- Update documentation as needed

#### 2. Test Your Changes
```bash
# Run all tests
npm test

# Run tests with coverage
npm run test:coverage

# Run linting
npm run lint

# Fix linting issues
npm run lint:fix
```

#### 3. Commit Your Changes
```bash
# Stage your changes
git add .

# Commit with descriptive message
git commit -m "feat(auth): add 2FA support for user authentication"
```

#### 4. Push and Create Pull Request
```bash
# Push to your fork
git push origin feature/your-feature-name

# Create pull request on GitHub
```

## 📝 Coding Standards

### TypeScript Guidelines

#### Code Style
```typescript
// Use meaningful variable names
const userEmail = 'user@example.com';
const isEmailVerified = true;

// Use descriptive function names
async function validateUserEmail(email: string): Promise<boolean> {
  // Implementation
}

// Use proper typing
interface User {
  id: string;
  email: string;
  isVerified: boolean;
}

// Use async/await properly
async function createUser(userData: CreateUserRequest): Promise<User> {
  try {
    const user = await prisma.user.create({
      data: userData
    });
    return user;
  } catch (error) {
    throw new Error(`Failed to create user: ${error.message}`);
  }
}
```

#### Error Handling
```typescript
// Use custom error classes
export class ValidationError extends Error {
  constructor(message: string, public field: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

// Handle errors consistently
try {
  const result = await operation();
  return NextResponse.json(result);
} catch (error) {
  if (error instanceof ValidationError) {
    return NextResponse.json(
      { error: 'Validation Error', message: error.message },
      { status: 400 }
    );
  }
  
  console.error('Unexpected error:', error);
  return NextResponse.json(
    { error: 'Internal Server Error' },
    { status: 500 }
  );
}
```

### API Design Guidelines

#### Endpoint Structure
```typescript
// Use RESTful conventions
GET    /api/users          // List users
GET    /api/users/:id      // Get user
POST   /api/users          // Create user
PUT    /api/users/:id      // Update user
DELETE /api/users/:id      // Delete user

// Use consistent response format
{
  "data": { ... },
  "message": "Success message",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

#### Request/Response Validation
```typescript
// Use Zod for validation
import { z } from 'zod';

const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50)
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = createUserSchema.parse(body);
    // Process validated data
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation Error', details: error.errors },
        { status: 400 }
      );
    }
  }
}
```

### Database Guidelines

#### Prisma Usage
```typescript
// Use transactions for related operations
await prisma.$transaction(async (tx) => {
  const user = await tx.user.create({
    data: userData
  });
  
  await tx.email.create({
    data: {
      userId: user.id,
      email: userData.email,
      isPrimary: true
    }
  });
});

// Use proper error handling
try {
  const user = await prisma.user.findUnique({
    where: { id: userId }
  });
  
  if (!user) {
    throw new Error('User not found');
  }
  
  return user;
} catch (error) {
  console.error('Database error:', error);
  throw error;
}
```

#### Query Optimization
```typescript
// Use select for specific fields
const user = await prisma.user.findUnique({
  where: { id: userId },
  select: {
    id: true,
    email: true,
    firstName: true,
    lastName: true
  }
});

// Use include for relations
const userWithEmails = await prisma.user.findUnique({
  where: { id: userId },
  include: {
    emails: true,
    passkeys: true
  }
});
```

## 🧪 Testing Guidelines

### Writing Tests

#### Unit Tests
```typescript
// Test individual functions
describe('hashPassword', () => {
  it('should hash a password', async () => {
    const password = 'TestPassword123!';
    const hashed = await hashPassword(password);
    
    expect(hashed).toBeDefined();
    expect(typeof hashed).toBe('string');
    expect(hashed).not.toBe(password);
  });
});
```

#### Integration Tests
```typescript
// Test API endpoints
describe('POST /api/auth/login', () => {
  it('should login with valid credentials', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test@example.com',
        password: 'password123'
      });
    
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('accessToken');
  });
});
```

#### Test Structure
```typescript
describe('Feature Name', () => {
  beforeEach(() => {
    // Setup before each test
  });

  afterEach(() => {
    // Cleanup after each test
  });

  describe('Specific Function', () => {
    it('should do something specific', () => {
      // Arrange
      const input = 'test input';
      
      // Act
      const result = functionToTest(input);
      
      // Assert
      expect(result).toBe('expected output');
    });
  });
});
```

### Test Coverage

#### Coverage Requirements
- **Statements**: 80%+
- **Branches**: 80%+
- **Functions**: 80%+
- **Lines**: 80%+

#### Critical Path Coverage
- **Authentication**: 95%+
- **Authorization**: 95%+
- **Data Validation**: 90%+
- **Error Handling**: 85%+

## 📚 Documentation Guidelines

### Code Documentation

#### Function Documentation
```typescript
/**
 * Generates a JWT access token for the given user
 * @param user - The user object containing id, email, and role
 * @param options - Optional configuration for token generation
 * @returns Promise resolving to the generated access token
 * @throws {Error} When user data is invalid or token generation fails
 */
async function generateAccessToken(
  user: User,
  options?: TokenOptions
): Promise<string> {
  // Implementation
}
```

#### API Documentation
```typescript
/**
 * POST /api/auth/login
 * 
 * Authenticate user with email and password
 * 
 * @param email - User's email address
 * @param password - User's password
 * @returns Access token and user information
 * @throws {ValidationError} When input is invalid
 * @throws {AuthenticationError} When credentials are invalid
 */
export async function POST(request: NextRequest) {
  // Implementation
}
```

### README Updates

#### Feature Documentation
```markdown
## New Feature: 2FA Support

### Overview
Two-factor authentication support has been added to enhance security.

### Usage
```typescript
// Setup 2FA
const { secret, qrCode } = await auth.setup2FA(userId);

// Verify 2FA
const isValid = await auth.verify2FA(userId, token);
```

### API Endpoints
- `POST /api/auth/advanced/2fa/setup` - Setup 2FA
- `POST /api/auth/advanced/2fa/verify` - Verify 2FA
```

## 🔍 Code Review Process

### Pull Request Guidelines

#### PR Template
```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
- [ ] Unit tests pass
- [ ] Integration tests pass
- [ ] Manual testing completed
- [ ] New tests added for new functionality

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Documentation updated
- [ ] No breaking changes (or breaking changes documented)
- [ ] Performance impact considered
- [ ] Security implications reviewed
```

#### Review Checklist
- [ ] Code follows project conventions
- [ ] Tests are comprehensive and pass
- [ ] Documentation is updated
- [ ] No security vulnerabilities
- [ ] Performance is acceptable
- [ ] Error handling is proper
- [ ] Logging is appropriate

### Review Process

#### For Contributors
1. **Self-Review**: Review your own code before submitting
2. **Test Coverage**: Ensure adequate test coverage
3. **Documentation**: Update relevant documentation
4. **Performance**: Consider performance implications

#### For Reviewers
1. **Code Quality**: Check code style and structure
2. **Functionality**: Verify the implementation works correctly
3. **Security**: Look for security vulnerabilities
4. **Tests**: Ensure tests are comprehensive
5. **Documentation**: Verify documentation is updated

## 🚀 Release Process

### Versioning

#### Semantic Versioning
- **MAJOR**: Breaking changes
- **MINOR**: New features (backward compatible)
- **PATCH**: Bug fixes (backward compatible)

#### Version Bumps
```bash
# Patch version (bug fixes)
npm version patch

# Minor version (new features)
npm version minor

# Major version (breaking changes)
npm version major
```

### Release Checklist

#### Pre-Release
- [ ] All tests pass
- [ ] Documentation is updated
- [ ] Changelog is updated
- [ ] Version is bumped
- [ ] Security review completed

#### Release
- [ ] Create release tag
- [ ] Generate release notes
- [ ] Deploy to staging
- [ ] Deploy to production
- [ ] Monitor for issues

## 🐛 Bug Reports

### Bug Report Template

```markdown
## Bug Description
Clear description of the bug

## Steps to Reproduce
1. Go to '...'
2. Click on '...'
3. See error

## Expected Behavior
What you expected to happen

## Actual Behavior
What actually happened

## Environment
- OS: [e.g. Ubuntu 20.04]
- Node.js: [e.g. 18.0.0]
- Browser: [e.g. Chrome 91]

## Additional Context
Any other context about the problem
```

### Bug Fix Process

1. **Reproduce**: Confirm the bug exists
2. **Investigate**: Find the root cause
3. **Fix**: Implement the fix
4. **Test**: Ensure the fix works
5. **Document**: Update documentation if needed

## 💡 Feature Requests

### Feature Request Template

```markdown
## Feature Description
Clear description of the requested feature

## Use Case
Why is this feature needed?

## Proposed Solution
How should this feature work?

## Alternatives
What alternatives have you considered?

## Additional Context
Any other context about the feature request
```

### Feature Development Process

1. **Discussion**: Discuss the feature with maintainers
2. **Design**: Create a design document
3. **Implementation**: Implement the feature
4. **Testing**: Test the feature thoroughly
5. **Documentation**: Document the feature
6. **Review**: Get code review approval

## 🔒 Security Guidelines

### Security Best Practices

#### Input Validation
```typescript
// Always validate input
const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
});

const validatedData = schema.parse(input);
```

#### SQL Injection Prevention
```typescript
// Use Prisma ORM (prevents SQL injection)
const user = await prisma.user.findUnique({
  where: { email: userEmail }
});

// Never use raw SQL with user input
// BAD: `SELECT * FROM users WHERE email = '${email}'`
```

#### Authentication
```typescript
// Always verify authentication
const authResult = await authenticateToken(request);
if (!authResult) {
  return NextResponse.json(
    { error: 'Unauthorized' },
    { status: 401 }
  );
}
```

### Security Reporting

#### Reporting Security Issues
- **Email**: security@yourdomain.com
- **Process**: 
  1. Report privately
  2. Wait for response
  3. Follow responsible disclosure
  4. Do not disclose publicly until fixed

## 📞 Getting Help

### Communication Channels

#### GitHub Issues
- **Bug Reports**: Use issue templates
- **Feature Requests**: Use feature request template
- **Questions**: Use discussion labels

#### Community Guidelines
- Be respectful and inclusive
- Help others when possible
- Follow the code of conduct
- Keep discussions on-topic

### Resources

#### Documentation
- [API Documentation](../api/README.md)
- [Architecture Guide](../architecture/README.md)
- [Testing Guide](../testing/README.md)
- [Deployment Guide](../deployment/README.md)

#### Development Tools
- [VS Code Extensions](./vscode-extensions.md)
- [Debugging Guide](./debugging.md)
- [Performance Tips](./performance.md)

## 🎉 Recognition

### Contributors
- Contributors are recognized in the README
- Significant contributions are highlighted
- Regular contributors may be invited as maintainers

### Contribution Types
- **Code**: Bug fixes, features, improvements
- **Documentation**: Guides, API docs, examples
- **Testing**: Test cases, test improvements
- **Community**: Helping others, discussions

Thank you for contributing to the React Native Backend project! Your contributions help make the project better for everyone.
