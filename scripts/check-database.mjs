import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function checkDatabase() {
  try {
    console.log('🔍 Checking database connection and data...\n')
    
    // Test database connection
    await prisma.$connect()
    console.log('✅ Database connection: SUCCESS')
    
    // Check users table
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        emailVerified: true,
        _count: {
          select: {
            accounts: true,
            sessions: true
          }
        }
      }
    })
    
    console.log(`\n👥 Users in database: ${users.length}`)
    
    if (users.length > 0) {
      console.log('\nUser Details:')
      users.forEach((user, index) => {
        console.log(`${index + 1}. ${user.email}`)
        console.log(`   ID: ${user.id}`)
        console.log(`   Name: ${user.name || 'Not set'}`)
        console.log(`   Role: ${user.role}`)
        console.log(`   Created: ${user.createdAt}`)
        console.log(`   Email Verified: ${user.emailVerified ? 'Yes' : 'No'}`)
        console.log(`   Accounts: ${user._count.accounts}`)
        console.log(`   Sessions: ${user._count.sessions}`)
        console.log('')
      })
    }
    
    // Check accounts table
    const accounts = await prisma.account.findMany()
    console.log(`🔗 Accounts in database: ${accounts.length}`)
    
    // Check sessions table
    const sessions = await prisma.session.findMany()
    console.log(`🎫 Sessions in database: ${sessions.length}`)
    
    // Check verification tokens
    const verificationTokens = await prisma.verificationToken.findMany()
    console.log(`📧 Verification tokens: ${verificationTokens.length}`)
    
    // Check password reset tokens
    const passwordResetTokens = await prisma.passwordResetToken.findMany()
    console.log(`🔑 Password reset tokens: ${passwordResetTokens.length}`)
    
    // Database statistics
    console.log('\n📊 Database Statistics:')
    console.log(`   Total Users: ${users.length}`)
    console.log(`   Admins: ${users.filter(u => u.role === 'admin').length}`)
    console.log(`   Regular Users: ${users.filter(u => u.role === 'user').length}`)
    console.log(`   Verified Emails: ${users.filter(u => u.emailVerified).length}`)
    console.log(`   Unverified Emails: ${users.filter(u => !u.emailVerified).length}`)
    
    console.log('\n✅ Database check completed successfully!')
    
  } catch (error) {
    console.error('❌ Database check failed:', error)
  } finally {
    await prisma.$disconnect()
  }
}

checkDatabase()
