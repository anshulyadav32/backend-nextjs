import fetch from 'cross-fetch'

const BASE_URL = 'http://localhost:3002/api'

async function testEndpoint(path, method = 'GET', body = null) {
  try {
    console.log(`\n🔍 Testing ${method} ${path}...`)
    
    const options = {
      method,
      headers: { 'Content-Type': 'application/json' }
    }
    
    if (body) {
      options.body = JSON.stringify(body)
    }
    
    const response = await fetch(`${BASE_URL}${path}`, options)
    const data = await response.text()
    
    console.log(`   Status: ${response.status}`)
    console.log(`   Response: ${data.substring(0, 200)}${data.length > 200 ? '...' : ''}`)
    
    return { status: response.status, data }
  } catch (error) {
    console.log(`   ❌ Error: ${error.message}`)
    return { error: error.message }
  }
}

async function runTests() {
  console.log('🚀 Starting comprehensive API tests...\n')
  
  // Test health endpoint
  await testEndpoint('/health')
  
  // Test endpoints listing
  await testEndpoint('/endpoints')
  
  // Test auth session
  await testEndpoint('/auth/session')
  
  // Test login with admin credentials
  await testEndpoint('/auth/login', 'POST', {
    email: 'admin@test.com',
    password: 'admin123'
  })
  
  // Test registration endpoint (should fail with existing user)
  await testEndpoint('/auth/register', 'POST', {
    email: 'admin@test.com',
    password: 'test123',
    name: 'Test User'
  })
  
  // Test registration with new user
  await testEndpoint('/auth/register', 'POST', {
    email: 'test@example.com',
    password: 'test123',
    name: 'Test User'
  })
  
  console.log('\n✅ API testing complete!')
}

runTests().catch(console.error)
