export default function Home() {
  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h1>🚀 Next.js Backend API</h1>
      <p>Your React Native backend is running successfully!</p>
      <p>Environment: {process.env.NODE_ENV || 'development'}</p>
      <p>Timestamp: {new Date().toISOString()}</p>
      
      <h2>Available Endpoints:</h2>
      <ul>
        <li><a href="/api">GET /api - API status</a></li>
        <li><a href="/api/health">GET /api/health - Health check</a></li>
      </ul>
    </div>
  )
}