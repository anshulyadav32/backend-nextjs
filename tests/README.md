# Comprehensive Testing Framework

This directory contains a complete testing suite for the Next.js frontend application, covering all aspects of testing from unit tests to end-to-end testing.

## Testing Categories

### 1. Unit Testing (`/unit`)
- **Purpose**: Test individual components and functions in isolation
- **Tools**: Jest, React Testing Library
- **Coverage**: Components, utilities, hooks, and business logic
- **Run**: `npm run test:unit`

### 2. Integration Testing (`/integration`)
- **Purpose**: Test how different parts of the application work together
- **Tools**: Jest, MSW (Mock Service Worker)
- **Coverage**: API integrations, component interactions, data flow
- **Run**: `npm run test:integration`

### 3. End-to-End Testing (`/e2e`)
- **Purpose**: Test complete user workflows from start to finish
- **Tools**: Playwright
- **Coverage**: User journeys, cross-browser compatibility, real user scenarios
- **Run**: `npm run test:e2e`

### 4. Functional Testing (`/functional`)
- **Purpose**: Test specific functionality and user workflows
- **Tools**: Playwright, Jest
- **Coverage**: User stories, business processes, feature validation
- **Run**: `npm run test:functional`

### 5. Performance Testing (`/performance`)
- **Purpose**: Test application performance under various loads
- **Tools**: K6, Artillery, Lighthouse
- **Coverage**: Load testing, stress testing, performance metrics
- **Run**: `npm run test:performance`

### 6. Security Testing (`/security`)
- **Purpose**: Test application security and vulnerability protection
- **Tools**: Playwright, Jest, Axe-core
- **Coverage**: XSS protection, CSRF protection, authentication security
- **Run**: `npm run test:security`

### 7. Regression Testing (`/regression`)
- **Purpose**: Ensure new changes don't break existing functionality
- **Tools**: Playwright, Jest
- **Coverage**: Critical paths, API endpoints, user flows
- **Run**: `npm run test:regression`

### 8. Acceptance Testing (`/acceptance`)
- **Purpose**: Validate that the application meets business requirements
- **Tools**: Playwright, Jest
- **Coverage**: User stories, business rules, stakeholder requirements
- **Run**: `npm run test:acceptance`

### 9. Snapshot Testing (`/snapshots`)
- **Purpose**: Detect unexpected changes in component output
- **Tools**: Jest
- **Coverage**: Component rendering, UI consistency
- **Run**: `npm run test:snapshots`

### 10. Mocking/Stubbing (`/mocks`)
- **Purpose**: Mock external dependencies and services
- **Tools**: MSW, Jest
- **Coverage**: API mocking, service mocking, data mocking
- **Run**: `npm run test:mocking`

## Test Scripts

### Individual Test Categories
```bash
npm run test:unit          # Unit tests only
npm run test:integration   # Integration tests only
npm run test:functional    # Functional tests only
npm run test:security      # Security tests only
npm run test:regression    # Regression tests only
npm run test:acceptance    # Acceptance tests only
npm run test:snapshots     # Snapshot tests only
npm run test:e2e          # End-to-end tests only
```

### E2E Testing Options
```bash
npm run test:e2e          # Run E2E tests headless
npm run test:e2e:headed   # Run E2E tests with browser UI
npm run test:e2e:ui       # Run E2E tests with Playwright UI
```

### Performance Testing
```bash
npm run test:performance   # K6 load testing
npm run test:lighthouse   # Lighthouse performance audit
```

### Comprehensive Testing
```bash
npm run test:all          # Run all test categories
npm run test:coverage     # Run tests with coverage report
npm run test:ci           # Run tests in CI mode
```

## Test Configuration

### Jest Configuration
- **File**: `jest.config.js`
- **Setup**: `jest.setup.js`
- **Coverage**: 80% threshold for all metrics
- **Environment**: jsdom for React components

### Playwright Configuration
- **File**: `playwright.config.ts`
- **Browsers**: Chromium, Firefox, WebKit
- **Devices**: Desktop, Tablet, Mobile
- **Features**: Screenshots, videos, traces on failure

### Performance Testing
- **K6**: Load testing with realistic user scenarios
- **Artillery**: HTTP load testing
- **Lighthouse**: Performance auditing and metrics

## Test Data and Fixtures

### Mock Data
- **Location**: `/tests/mocks/`
- **Purpose**: Provide consistent test data
- **Tools**: MSW handlers, Jest mocks

### Test Utilities
- **Setup**: Common test setup and teardown
- **Helpers**: Reusable test utilities
- **Fixtures**: Test data and mock responses

## Continuous Integration

### GitHub Actions
- **Unit Tests**: Run on every push
- **Integration Tests**: Run on pull requests
- **E2E Tests**: Run on main branch
- **Performance Tests**: Run weekly

### Test Reporting
- **Coverage**: HTML and JSON reports
- **E2E**: Playwright HTML report
- **Performance**: Lighthouse reports
- **Security**: Security scan results

## Best Practices

### Writing Tests
1. **Arrange-Act-Assert**: Structure tests clearly
2. **Descriptive Names**: Use clear, descriptive test names
3. **Single Responsibility**: One test per scenario
4. **Independent Tests**: Tests should not depend on each other
5. **Clean Setup**: Proper setup and teardown

### Test Maintenance
1. **Regular Updates**: Keep tests up to date with code changes
2. **Remove Obsolete Tests**: Delete tests for removed features
3. **Refactor Tests**: Improve test quality over time
4. **Monitor Coverage**: Maintain good test coverage

### Performance Considerations
1. **Parallel Execution**: Run tests in parallel when possible
2. **Mock External Services**: Avoid real API calls in tests
3. **Optimize Test Data**: Use minimal test data
4. **Clean Up Resources**: Properly clean up after tests

## Troubleshooting

### Common Issues
1. **Flaky Tests**: Use proper waits and assertions
2. **Slow Tests**: Optimize test setup and data
3. **Coverage Issues**: Add missing test cases
4. **E2E Failures**: Check browser compatibility

### Debugging
1. **Jest Debug**: Use `npm run test:debug`
2. **Playwright Debug**: Use `npm run test:e2e:ui`
3. **Coverage Reports**: Check coverage reports for gaps
4. **Test Logs**: Review test execution logs

## Resources

### Documentation
- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [Playwright Documentation](https://playwright.dev/docs/intro)
- [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
- [MSW Documentation](https://mswjs.io/docs/)

### Tools
- [K6 Documentation](https://k6.io/docs/)
- [Lighthouse Documentation](https://developers.google.com/web/tools/lighthouse)
- [Axe-core Documentation](https://github.com/dequelabs/axe-core)
