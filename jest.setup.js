// jest.setup.js
// Example: Set up global test hooks, environment variables, or mocks

beforeAll(() => {
  // You can set up global variables, mocks, etc. here
  process.env.TEST = 'true';
});

afterAll(() => {
  // Clean up if needed
});
