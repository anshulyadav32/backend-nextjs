import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'

const prisma = new PrismaClient()

async function createAdminUser(email, password, name = 'Admin') {
  try {
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    })
    
    if (existingUser) {
      console.log('⚠️  User already exists with email:', email)
      
      // Ask if they want to update the existing user to admin
      console.log('🔄 Promoting existing user to admin role...')
      const updatedUser = await prisma.user.update({
        where: { email },
        data: { 
          role: 'admin',
          ...(password ? { password: await bcrypt.hash(password, 10) } : {})
        }
      })
      
      console.log('✅ User promoted to admin:', {
        id: updatedUser.id,
        email: updatedUser.email,
        name: updatedUser.name,
        role: updatedUser.role
      })
      return
    }
    
    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10)
    
    // Create new admin user
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        role: 'admin',
        emailVerified: new Date() // Mark as verified
      }
    })
    
    console.log('✅ Admin user created successfully:', {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role
    })
    
  } catch (error) {
    console.error('❌ Error creating admin user:', error)
  } finally {
    await prisma.$disconnect()
  }
}

// Get arguments from command line
const email = process.argv[2]
const password = process.argv[3]
const name = process.argv[4] || 'Admin'

if (!email || !password) {
  console.log('Usage: node scripts/create-admin.mjs <email> <password> [name]')
  console.log('Example: node scripts/create-admin.mjs admin@test.com mypassword123 "Admin User"')
  process.exit(1)
}

createAdminUser(email, password, name)
