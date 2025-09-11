import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function parseDatabase() {
  console.log('🔍 DATABASE PARSER - Quick Analysis')
  console.log('=====================================')
  
  try {
    await prisma.$connect()
    console.log('✅ Connected to database')

    // Parse users with detailed info
    console.log('\n👥 PARSING USERS:')
    const users = await prisma.user.findMany({
      include: {
        _count: {
          select: { accounts: true, sessions: true }
        }
      }
    })

    if (users.length === 0) {
      console.log('   No users found in database')
    } else {
      users.forEach((user, index) => {
        console.log(`\n${index + 1}. User: ${user.email}`)
        console.log(`   ID: ${user.id}`)
        console.log(`   Name: ${user.name || 'Not set'}`)
        console.log(`   Role: ${user.role}`)
        console.log(`   Created: ${user.createdAt}`)
        console.log(`   Email Verified: ${user.emailVerified ? 'Yes' : 'No'}`)
        console.log(`   Has Password: ${user.password ? 'Yes' : 'No'}`)
        console.log(`   Accounts: ${user._count.accounts}`)
        console.log(`   Sessions: ${user._count.sessions}`)
      })
    }

    // Parse and count all tables
    console.log('\n📊 TABLE COUNTS:')
    const counts = {
      users: await prisma.user.count(),
      accounts: await prisma.account.count(),
      sessions: await prisma.session.count(),
      verificationTokens: await prisma.verificationToken.count(),
      passwordResetTokens: await prisma.passwordResetToken.count()
    }

    Object.entries(counts).forEach(([table, count]) => {
      console.log(`   ${table}: ${count}`)
    })

    // Parse sessions
    console.log('\n🎫 ACTIVE SESSIONS:')
    const activeSessions = await prisma.session.findMany({
      where: {
        expires: {
          gt: new Date()
        }
      },
      include: {
        user: {
          select: {
            email: true
          }
        }
      }
    })

    if (activeSessions.length === 0) {
      console.log('   No active sessions')
    } else {
      activeSessions.forEach((session, index) => {
        console.log(`   ${index + 1}. ${session.user.email} - Expires: ${session.expires}`)
      })
    }

    console.log('\n✅ Database parsing complete!')

  } catch (error) {
    console.error('❌ Database parsing failed:', error.message)
  } finally {
    await prisma.$disconnect()
  }
}

parseDatabase()
