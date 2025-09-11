console.log("=== DATABASE STATUS CHECK ===")
console.log(new Date().toISOString())

import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

try {
  await prisma.$connect()
  console.log("✅ Database connection: SUCCESS")
  
  const count = await prisma.user.count()
  console.log(`👥 Users in database: ${count}`)
  
  if (count > 0) {
    const users = await prisma.user.findMany({ take: 5 })
    console.log("📋 User list:")
    users.forEach(user => {
      console.log(`  - ${user.email} (${user.role}) [ID: ${user.id}]`)
    })
  }
  
  await prisma.$disconnect()
  console.log("✅ Database check completed")
} catch (error) {
  console.error("❌ Database error:", error.message)
}
