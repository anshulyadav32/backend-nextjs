import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

console.log('🔍 DATABASE MART PARSING & EXPORT')
console.log('=================================')
console.log('Time:', new Date().toISOString())

try {
  await prisma.$connect()
  console.log('✅ Database connected')

  // Get all users with details
  const users = await prisma.user.findMany()
  console.log(`\n👥 USERS ANALYSIS (${users.length} total):`)
  
  users.forEach((user, i) => {
    console.log(`${i + 1}. ${user.email}`)
    console.log(`   ID: ${user.id}`)
    console.log(`   Name: ${user.name || 'None'}`)
    console.log(`   Role: ${user.role}`)
    console.log(`   Created: ${user.createdAt}`)
    console.log(`   Verified: ${user.emailVerified ? 'Yes' : 'No'}`)
    console.log(`   Password: ${user.password ? 'Set' : 'None'}`)
  })

  // Count all tables
  const counts = {
    users: await prisma.user.count(),
    accounts: await prisma.account.count(), 
    sessions: await prisma.session.count(),
    verificationTokens: await prisma.verificationToken.count(),
    passwordResetTokens: await prisma.passwordResetToken.count()
  }

  console.log('\n📊 TABLE COUNTS:')
  Object.entries(counts).forEach(([table, count]) => {
    console.log(`   ${table}: ${count}`)
  })

  // Role breakdown
  const roleCount = {}
  users.forEach(user => {
    roleCount[user.role] = (roleCount[user.role] || 0) + 1
  })

  console.log('\n👑 ROLES:')
  Object.entries(roleCount).forEach(([role, count]) => {
    console.log(`   ${role}: ${count}`)
  })

  // Active sessions
  const activeSessions = await prisma.session.findMany({
    where: { expires: { gt: new Date() } },
    include: { user: { select: { email: true } } }
  })

  console.log(`\n🎫 ACTIVE SESSIONS: ${activeSessions.length}`)
  activeSessions.forEach((session, i) => {
    console.log(`   ${i + 1}. ${session.user.email} - expires ${session.expires}`)
  })

  console.log('\n✅ Database analysis complete!')
  console.log(`📊 Total records: ${Object.values(counts).reduce((a, b) => a + b, 0)}`)

} catch (error) {
  console.error('❌ Error:', error.message)
} finally {
  await prisma.$disconnect()
}
