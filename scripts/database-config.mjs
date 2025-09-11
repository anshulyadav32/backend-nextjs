import fs from 'fs'

console.log('🔧 DATABASE CONFIGURATION MANAGER')
console.log('=================================')

const envFile = '.env'
const schemaFile = 'prisma/schema.prisma'

function getCurrentDatabaseConfig() {
  try {
    const envContent = fs.readFileSync(envFile, 'utf8')
    const databaseUrl = envContent.match(/DATABASE_URL=(.+)/)?.[1] || ''
    
    if (databaseUrl.startsWith('postgresql://')) {
      return 'postgresql'
    } else if (databaseUrl.startsWith('file:')) {
      return 'sqlite'
    } else {
      return 'unknown'
    }
  } catch (error) {
    console.error('❌ Could not read .env file:', error.message)
    return 'error'
  }
}

function updatePrismaSchema(provider, url) {
  try {
    let schemaContent = fs.readFileSync(schemaFile, 'utf8')
    
    // Update datasource block
    const newDatasource = `datasource db {
  provider = "${provider}"
  url      = ${url}
}`
    
    schemaContent = schemaContent.replace(
      /datasource db \{[\s\S]*?\}/,
      newDatasource
    )
    
    fs.writeFileSync(schemaFile, schemaContent)
    console.log(`✅ Updated Prisma schema for ${provider}`)
  } catch (error) {
    console.error('❌ Could not update Prisma schema:', error.message)
  }
}

function switchToSQLite() {
  console.log('\n🔄 Switching to SQLite database...')
  
  // Update .env file
  let envContent = fs.readFileSync(envFile, 'utf8')
  envContent = envContent.replace(
    /DATABASE_URL=.+/,
    'DATABASE_URL=file:./dev.db'
  )
  fs.writeFileSync(envFile, envContent)
  
  // Update Prisma schema
  updatePrismaSchema('sqlite', '"file:./dev.db"')
  
  console.log('✅ Switched to SQLite database')
  console.log('💡 Run: npm run setup-database to initialize')
}

function switchToPostgreSQL() {
  console.log('\n🔄 Switching to PostgreSQL database...')
  
  // Update .env file (keep existing PostgreSQL URL)
  let envContent = fs.readFileSync(envFile, 'utf8')
  if (!envContent.includes('postgresql://')) {
    console.log('⚠️  No PostgreSQL URL found in .env file')
    console.log('💡 Please add DATABASE_URL with your PostgreSQL connection string')
    return
  }
  
  // Update Prisma schema
  updatePrismaSchema('postgresql', 'env("DATABASE_URL")')
  
  console.log('✅ Switched to PostgreSQL database')
  console.log('💡 Run: npx prisma db push to sync schema')
}

// Main execution
const currentDb = getCurrentDatabaseConfig()
console.log(`📊 Current database: ${currentDb}`)

const args = process.argv.slice(2)
const command = args[0]

switch (command) {
  case 'sqlite':
    switchToSQLite()
    break
  case 'postgresql':
  case 'postgres':
    switchToPostgreSQL()
    break
  case 'status':
    console.log(`\n📊 Current Configuration:`)
    console.log(`   Database: ${currentDb}`)
    if (currentDb === 'postgresql') {
      console.log('   Provider: PostgreSQL (Neon)')
      console.log('   Status: Remote database')
    } else if (currentDb === 'sqlite') {
      console.log('   Provider: SQLite')
      console.log('   Status: Local file database')
    }
    break
  default:
    console.log('\n📖 Usage:')
    console.log('   node scripts/database-config.mjs sqlite     # Switch to SQLite')
    console.log('   node scripts/database-config.mjs postgresql # Switch to PostgreSQL')
    console.log('   node scripts/database-config.mjs status     # Show current config')
    break
}
