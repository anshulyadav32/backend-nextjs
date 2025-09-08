#!/usr/bin/env node

/**
 * API Authentication Test Script
 * 
 * This script demonstrates how to use the API-based authentication endpoints
 * with fetch requests.
 */

const API_BASE_URL = 'http://localhost:3001/api';

// Store cookies for session management
let cookies = [];

/**
 * Perform API login with credentials
 */
async function login(email, password) {
  console.log(`\n[TEST] Attempting to log in as ${email}...`);
  
  try {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, password }),
      credentials: 'include'
    });
    
    // Extract cookies from response
    const setCookies = response.headers.getSetCookie?.() || [];
    if (setCookies.length > 0) {
      cookies = setCookies;
      console.log('Cookies received:', cookies.length);
    }
    
    const data = await response.json();
    
    if (response.ok) {
      console.log('✅ Login successful!');
      console.log('Response:', data);
      return true;
    } else {
      console.log('❌ Login failed!');
      console.log('Error:', data.error);
      return false;
    }
  } catch (error) {
    console.error('Error during login request:', error.message);
    return false;
  }
}

/**
 * Get current user session
 */
async function getSession() {
  console.log('\n[TEST] Getting current session...');
  
  try {
    const response = await fetch(`${API_BASE_URL}/auth/session`, {
      method: 'GET',
      headers: {
        'Cookie': cookies.join('; ')
      },
      credentials: 'include'
    });
    
    const data = await response.json();
    
    if (response.ok) {
      console.log('✅ Session fetched successfully!');
      console.log('Authenticated:', data.authenticated);
      if (data.authenticated) {
        console.log('User:', data.user);
      } else {
        console.log('No authenticated session');
      }
    } else {
      console.log('❌ Failed to fetch session!');
      console.log('Error:', data.error);
    }
  } catch (error) {
    console.error('Error during session request:', error.message);
  }
}

/**
 * Logout current user
 */
async function logout() {
  console.log('\n[TEST] Attempting to log out...');
  
  try {
    const response = await fetch(`${API_BASE_URL}/auth/logout`, {
      method: 'POST',
      headers: {
        'Cookie': cookies.join('; ')
      },
      credentials: 'include'
    });
    
    const data = await response.json();
    
    if (response.ok) {
      console.log('✅ Logout successful!');
      console.log('Response:', data);
      cookies = [];
      return true;
    } else {
      console.log('❌ Logout failed!');
      console.log('Error:', data.error);
      return false;
    }
  } catch (error) {
    console.error('Error during logout request:', error.message);
    return false;
  }
}

/**
 * Run the test
 */
async function runTest() {
  console.log('=== API Authentication Test ===');
  
  // Replace with valid credentials for your system
  const email = 'test@example.com';
  const password = 'password123';
  
  // Test the complete authentication flow
  const isLoggedIn = await login(email, password);
  
  if (isLoggedIn) {
    await getSession();
    await logout();
    await getSession(); // Should show not authenticated after logout
  }
  
  console.log('\n=== Test Complete ===');
}

// Execute the test
runTest().catch(console.error);
