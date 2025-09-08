// API Health Check Script
// Usage: node check-health.mjs [url]

const defaultUrl = 'http://localhost:3001/api/health';
const url = process.argv[2] || defaultUrl;

console.log(`Checking API health at: ${url}`);

async function checkHealth() {
  try {
    const response = await fetch(url);
    const data = await response.json();
    
    console.log('Status:', response.status);
    console.log('Response:', data);
    
    if (response.ok) {
      console.log('✅ API is running successfully!');
      return true;
    } else {
      console.error('❌ API returned an error status');
      return false;
    }
  } catch (error) {
    console.error('❌ Failed to connect to API:', error.message);
    return false;
  }
}

checkHealth()
  .then(isHealthy => {
    if (!isHealthy) process.exit(1);
  });
