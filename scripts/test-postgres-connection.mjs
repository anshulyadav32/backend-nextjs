import { PrismaClient } from '@prisma/client'

console.log('🔍 Testing PostgreSQL Database Connection')
console.log('========================================')

const prisma = new PrismaClient()

async function testConnection() {
  try {
    console.log('📡 Attempting to connect to PostgreSQL database...')
    
    // Test basic connection
    await prisma.$connect()
    console.log('✅ Database connection successful!')
    
    // Test a simple query
    console.log('🔍 Testing database query...')
    const result = await prisma.$queryRaw`SELECT 1 as test`
    console.log('✅ Database query successful:', result)
    
    // Check if tables exist
    console.log('🏗️  Checking database structure...')
    try {
      const userCount = await prisma.user.count()
      console.log(`✅ User table exists with ${userCount} records`)
    } catch (error) {
      console.log('⚠️  User table does not exist or needs migration')
      console.log('Error:', error.message)
    }
    
  } catch (error) {
    console.error('❌ Database connection failed:')
    console.error('Error:', error.message)
    
    if (error.message.includes('P1001')) {
      console.log('\n💡 This appears to be a connection issue.')
      console.log('   - Check if the database URL is correct')
      console.log('   - Verify network connectivity to the database')
    } else if (error.message.includes('P3000')) {
      console.log('\n💡 Database migration may be needed.')
      console.log('   - Run: npx prisma db push')
      console.log('   - Or: npx prisma migrate deploy')
    }
  } finally {
    await prisma.$disconnect()
  }
}

testConnection()
