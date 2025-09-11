import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'

const prisma = new PrismaClient()

async function setupProductionAdmin() {
  console.log('🚀 Setting up production admin user...')
  
  try {
    await prisma.$connect()
    console.log('✅ Connected to production database')

    // Create admin user
    const adminEmail = 'admin@test.com'
    const adminPassword = 'admin123'
    
    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { email: adminEmail }
    })
    
    if (existingUser) {
      console.log('⚠️  Admin user already exists')
      console.log(`   Email: ${existingUser.email}`)
      console.log(`   Role: ${existingUser.role}`)
      return
    }
    
    // Create new admin
    const hashedPassword = await bcrypt.hash(adminPassword, 10)
    
    const admin = await prisma.user.create({
      data: {
        email: adminEmail,
        password: hashedPassword,
        name: 'System Administrator',
        role: 'admin',
        emailVerified: new Date()
      }
    })
    
    console.log('✅ Production admin created successfully!')
    console.log(`   ID: ${admin.id}`)
    console.log(`   Email: ${admin.email}`)
    console.log(`   Name: ${admin.name}`)
    console.log(`   Role: ${admin.role}`)
    
  } catch (error) {
    console.error('❌ Failed to setup production admin:', error.message)
  } finally {
    await prisma.$disconnect()
  }
}

setupProductionAdmin()
