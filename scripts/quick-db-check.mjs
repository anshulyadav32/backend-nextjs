import fs from 'fs'
import path from 'path'

console.log('📁 Database File Check')
console.log('====================')

const dbPath = './prisma/dev.db'

try {
  // Check if database file exists
  if (fs.existsSync(dbPath)) {
    const stats = fs.statSync(dbPath)
    console.log('✅ Database file exists')
    console.log(`   Path: ${path.resolve(dbPath)}`)
    console.log(`   Size: ${stats.size} bytes`)
    console.log(`   Last Modified: ${stats.mtime}`)
    console.log(`   Created: ${stats.birthtime}`)
    
    if (stats.size > 0) {
      console.log('✅ Database file has content (non-empty)')
    } else {
      console.log('⚠️  Database file is empty')
    }
  } else {
    console.log('❌ Database file does not exist')
  }
  
  // Check schema file
  const schemaPath = './prisma/schema.prisma'
  if (fs.existsSync(schemaPath)) {
    console.log('✅ Schema file exists')
  } else {
    console.log('❌ Schema file missing')
  }
  
  // Check migrations
  const migrationsPath = './prisma/migrations'
  if (fs.existsSync(migrationsPath)) {
    const migrations = fs.readdirSync(migrationsPath).filter(f => f !== 'migration_lock.toml')
    console.log(`✅ Migrations folder exists with ${migrations.length} migrations`)
    migrations.forEach(migration => {
      console.log(`   - ${migration}`)
    })
  } else {
    console.log('❌ Migrations folder missing')
  }
  
} catch (error) {
  console.error('❌ Error checking database files:', error.message)
}

console.log('\n🔍 Now testing Prisma connection...')

// Import and test Prisma
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function quickTest() {
  try {
    // Quick connection test
    await prisma.$connect()
    console.log('✅ Prisma connection successful')
    
    // Count users
    const userCount = await prisma.user.count()
    console.log(`👥 Total users in database: ${userCount}`)
    
    if (userCount > 0) {
      // Get first user as sample
      const firstUser = await prisma.user.findFirst({
        select: {
          id: true,
          email: true,
          role: true,
          createdAt: true
        }
      })
      console.log('📝 Sample user:', firstUser)
    }
    
  } catch (error) {
    console.error('❌ Prisma connection failed:', error.message)
  } finally {
    await prisma.$disconnect()
  }
}

quickTest()
