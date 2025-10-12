import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('errors');
const authResponseTime = new Trend('auth_response_time');
const apiResponseTime = new Trend('api_response_time');

export const options = {
  stages: [
    { duration: '2m', target: 10 }, // Ramp up to 10 users
    { duration: '5m', target: 10 }, // Stay at 10 users
    { duration: '2m', target: 20 }, // Ramp up to 20 users
    { duration: '5m', target: 20 }, // Stay at 20 users
    { duration: '2m', target: 0 },  // Ramp down to 0 users
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests must complete below 500ms
    http_req_failed: ['rate<0.1'],    // Error rate must be below 10%
    errors: ['rate<0.1'],             // Custom error rate
    auth_response_time: ['p(95)<300'], // Auth endpoints should be fast
    api_response_time: ['p(95)<200'],  // API endpoints should be very fast
  },
};

const BASE_URL = 'http://localhost:3000';

export default function () {
  // Test authentication endpoints
  testAuthenticationEndpoints();
  
  // Test API endpoints
  testAPIEndpoints();
  
  // Test gateway endpoints
  testGatewayEndpoints();
  
  sleep(1);
}

function testAuthenticationEndpoints() {
  // Test user registration
  const registerPayload = JSON.stringify({
    email: `test-${__VU}-${__ITER}@example.com`,
    password: 'TestPassword123',
    firstName: 'Test',
    lastName: 'User'
  });

  const registerResponse = http.post(`${BASE_URL}/api/auth/register`, registerPayload, {
    headers: { 'Content-Type': 'application/json' },
  });

  const registerSuccess = check(registerResponse, {
    'registration status is 201': (r) => r.status === 201,
    'registration response time < 500ms': (r) => r.timings.duration < 500,
  });

  errorRate.add(!registerSuccess);
  authResponseTime.add(registerResponse.timings.duration);

  // Test user login
  const loginPayload = JSON.stringify({
    email: `test-${__VU}-${__ITER}@example.com`,
    password: 'TestPassword123'
  });

  const loginResponse = http.post(`${BASE_URL}/api/auth/login/password`, loginPayload, {
    headers: { 'Content-Type': 'application/json' },
  });

  const loginSuccess = check(loginResponse, {
    'login status is 200': (r) => r.status === 200,
    'login response time < 300ms': (r) => r.timings.duration < 300,
    'login returns access token': (r) => {
      try {
        const data = JSON.parse(r.body);
        return data.accessToken !== undefined;
      } catch (e) {
        return false;
      }
    },
  });

  errorRate.add(!loginSuccess);
  authResponseTime.add(loginResponse.timings.duration);

  // Test protected route with token
  if (loginSuccess) {
    const token = JSON.parse(loginResponse.body).accessToken;
    const meResponse = http.get(`${BASE_URL}/api/auth/me`, {
      headers: { 'Authorization': `Bearer ${token}` },
    });

    const meSuccess = check(meResponse, {
      'me endpoint status is 200': (r) => r.status === 200,
      'me response time < 200ms': (r) => r.timings.duration < 200,
    });

    errorRate.add(!meSuccess);
    apiResponseTime.add(meResponse.timings.duration);
  }
}

function testAPIEndpoints() {
  // Test health endpoint
  const healthResponse = http.get(`${BASE_URL}/api/health`);
  
  const healthSuccess = check(healthResponse, {
    'health status is 200': (r) => r.status === 200,
    'health response time < 100ms': (r) => r.timings.duration < 100,
    'health returns status': (r) => {
      try {
        const data = JSON.parse(r.body);
        return data.status === 'healthy';
      } catch (e) {
        return false;
      }
    },
  });

  errorRate.add(!healthSuccess);
  apiResponseTime.add(healthResponse.timings.duration);

  // Test API info endpoint
  const infoResponse = http.get(`${BASE_URL}/api/route`);
  
  const infoSuccess = check(infoResponse, {
    'info status is 200': (r) => r.status === 200,
    'info response time < 100ms': (r) => r.timings.duration < 100,
  });

  errorRate.add(!infoSuccess);
  apiResponseTime.add(infoResponse.timings.duration);
}

function testGatewayEndpoints() {
  // Test gateway info
  const gatewayInfoResponse = http.get(`${BASE_URL}/api/gateway/info`);
  
  const gatewayInfoSuccess = check(gatewayInfoResponse, {
    'gateway info status is 200': (r) => r.status === 200,
    'gateway info response time < 200ms': (r) => r.timings.duration < 200,
    'gateway info returns name': (r) => {
      try {
        const data = JSON.parse(r.body);
        return data.name === 'API Gateway';
      } catch (e) {
        return false;
      }
    },
  });

  errorRate.add(!gatewayInfoSuccess);
  apiResponseTime.add(gatewayInfoResponse.timings.duration);

  // Test gateway stats
  const gatewayStatsResponse = http.get(`${BASE_URL}/api/gateway/stats`);
  
  const gatewayStatsSuccess = check(gatewayStatsResponse, {
    'gateway stats status is 200': (r) => r.status === 200,
    'gateway stats response time < 200ms': (r) => r.timings.duration < 200,
    'gateway stats returns uptime': (r) => {
      try {
        const data = JSON.parse(r.body);
        return data.uptime !== undefined;
      } catch (e) {
        return false;
      }
    },
  });

  errorRate.add(!gatewayStatsSuccess);
  apiResponseTime.add(gatewayStatsResponse.timings.duration);
}

export function handleSummary(data) {
  return {
    'performance-report.html': htmlReport(data),
    'performance-report.json': JSON.stringify(data, null, 2),
    'performance-summary.txt': textSummary(data, { indent: ' ', enableColors: true }),
  };
}

function htmlReport(data) {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Performance Test Report</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .metric { margin: 10px 0; padding: 10px; border: 1px solid #ddd; }
        .pass { background-color: #d4edda; }
        .fail { background-color: #f8d7da; }
        table { width: 100%; border-collapse: collapse; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f2f2f2; }
      </style>
    </head>
    <body>
      <h1>Performance Test Report</h1>
      <div class="metric ${data.metrics.http_req_failed.values.rate < 0.1 ? 'pass' : 'fail'}">
        <h3>Error Rate: ${(data.metrics.http_req_failed.values.rate * 100).toFixed(2)}%</h3>
        <p>Threshold: < 10%</p>
      </div>
      <div class="metric ${data.metrics.http_req_duration.values.p95 < 500 ? 'pass' : 'fail'}">
        <h3>Response Time (95th percentile): ${data.metrics.http_req_duration.values.p95.toFixed(2)}ms</h3>
        <p>Threshold: < 500ms</p>
      </div>
      <h2>Test Summary</h2>
      <p>Total Requests: ${data.metrics.http_reqs.values.count}</p>
      <p>Failed Requests: ${data.metrics.http_req_failed.values.count}</p>
      <p>Average Response Time: ${data.metrics.http_req_duration.values.avg.toFixed(2)}ms</p>
    </body>
    </html>
  `;
}