import { PrismaClient } from '@prisma/client'
import fs from 'fs'
import path from 'path'

const prisma = new PrismaClient()

class DatabaseExporter {
  constructor() {
    this.exportDir = './exports'
    this.timestamp = new Date().toISOString().replace(/[:.]/g, '-')
  }

  async ensureExportDir() {
    if (!fs.existsSync(this.exportDir)) {
      fs.mkdirSync(this.exportDir, { recursive: true })
    }
  }

  async exportToJSON(data, filename) {
    await this.ensureExportDir()
    const filepath = path.join(this.exportDir, `${filename}-${this.timestamp}.json`)
    fs.writeFileSync(filepath, JSON.stringify(data, null, 2))
    return filepath
  }

  async exportToCSV(data, filename, headers) {
    await this.ensureExportDir()
    const filepath = path.join(this.exportDir, `${filename}-${this.timestamp}.csv`)
    
    let csv = headers.join(',') + '\n'
    data.forEach(row => {
      const values = headers.map(header => {
        const value = row[header] || ''
        return typeof value === 'string' && value.includes(',') 
          ? `"${value.replace(/"/g, '""')}"` 
          : value
      })
      csv += values.join(',') + '\n'
    })
    
    fs.writeFileSync(filepath, csv)
    return filepath
  }

  async checkDatabase() {
    console.log('🔍 DATABASE MART PARSING & EXPORT ANALYSIS')
    console.log('==========================================')
    console.log(`Timestamp: ${new Date().toISOString()}`)
    console.log('')

    try {
      // Connect to database
      await prisma.$connect()
      console.log('✅ Database connection established')

      // Comprehensive data extraction
      const results = {
        users: await this.analyzeUsers(),
        accounts: await this.analyzeAccounts(),
        sessions: await this.analyzeSessions(),
        tokens: await this.analyzeTokens(),
        statistics: await this.generateStatistics()
      }

      // Export data
      console.log('\n📤 EXPORTING DATA...')
      const jsonPath = await this.exportToJSON(results, 'database-export')
      console.log(`✅ JSON export: ${jsonPath}`)

      // Export users to CSV
      if (results.users.data.length > 0) {
        const csvPath = await this.exportToCSV(
          results.users.data,
          'users-export',
          ['id', 'email', 'name', 'role', 'createdAt', 'emailVerified']
        )
        console.log(`✅ Users CSV export: ${csvPath}`)
      }

      console.log('\n📋 SUMMARY REPORT')
      console.log('================')
      this.printSummary(results)

      return results

    } catch (error) {
      console.error('❌ Database analysis failed:', error)
      throw error
    } finally {
      await prisma.$disconnect()
    }
  }

  async analyzeUsers() {
    console.log('\n👥 ANALYZING USERS...')
    
    const users = await prisma.user.findMany({
      include: {
        accounts: {
          select: {
            provider: true,
            type: true,
            id: true
          }
        },
        sessions: {
          select: {
            expires: true,
            id: true
          }
        },
        _count: {
          select: {
            accounts: true,
            sessions: true
          }
        }
      }
    })

    const analysis = {
      total: users.length,
      byRole: {},
      byEmailVerification: { verified: 0, unverified: 0 },
      withPasswords: 0,
      withImages: 0,
      data: users.map(user => ({
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        emailVerified: user.emailVerified ? 'Yes' : 'No',
        hasPassword: user.password ? 'Yes' : 'No',
        hasImage: user.image ? 'Yes' : 'No',
        accountCount: user._count.accounts,
        sessionCount: user._count.sessions,
        providers: user.accounts.map(acc => acc.provider).join(', ') || 'None'
      }))
    }

    // Calculate statistics
    users.forEach(user => {
      analysis.byRole[user.role] = (analysis.byRole[user.role] || 0) + 1
      if (user.emailVerified) analysis.byEmailVerification.verified++
      else analysis.byEmailVerification.unverified++
      if (user.password) analysis.withPasswords++
      if (user.image) analysis.withImages++
    })

    console.log(`   Total users: ${analysis.total}`)
    console.log(`   Roles: ${JSON.stringify(analysis.byRole)}`)
    console.log(`   Email verified: ${analysis.byEmailVerification.verified}`)
    console.log(`   With passwords: ${analysis.withPasswords}`)

    return analysis
  }

  async analyzeAccounts() {
    console.log('\n🔗 ANALYZING ACCOUNTS...')
    
    const accounts = await prisma.account.findMany({
      include: {
        user: {
          select: {
            email: true,
            name: true
          }
        }
      }
    })

    const analysis = {
      total: accounts.length,
      byProvider: {},
      byType: {},
      data: accounts
    }

    accounts.forEach(account => {
      analysis.byProvider[account.provider] = (analysis.byProvider[account.provider] || 0) + 1
      analysis.byType[account.type] = (analysis.byType[account.type] || 0) + 1
    })

    console.log(`   Total accounts: ${analysis.total}`)
    console.log(`   Providers: ${JSON.stringify(analysis.byProvider)}`)
    console.log(`   Types: ${JSON.stringify(analysis.byType)}`)

    return analysis
  }

  async analyzeSessions() {
    console.log('\n🎫 ANALYZING SESSIONS...')
    
    const sessions = await prisma.session.findMany({
      include: {
        user: {
          select: {
            email: true,
            name: true
          }
        }
      }
    })

    const now = new Date()
    const activeSessions = sessions.filter(s => s.expires > now)
    const expiredSessions = sessions.filter(s => s.expires <= now)

    const analysis = {
      total: sessions.length,
      active: activeSessions.length,
      expired: expiredSessions.length,
      data: sessions
    }

    console.log(`   Total sessions: ${analysis.total}`)
    console.log(`   Active: ${analysis.active}`)
    console.log(`   Expired: ${analysis.expired}`)

    return analysis
  }

  async analyzeTokens() {
    console.log('\n🔑 ANALYZING TOKENS...')
    
    const verificationTokens = await prisma.verificationToken.findMany()
    const passwordResetTokens = await prisma.passwordResetToken.findMany()

    const now = new Date()
    const activeVerificationTokens = verificationTokens.filter(t => t.expires > now)
    const activePasswordResetTokens = passwordResetTokens.filter(t => t.expires > now)

    const analysis = {
      verification: {
        total: verificationTokens.length,
        active: activeVerificationTokens.length,
        expired: verificationTokens.length - activeVerificationTokens.length
      },
      passwordReset: {
        total: passwordResetTokens.length,
        active: activePasswordResetTokens.length,
        expired: passwordResetTokens.length - activePasswordResetTokens.length
      }
    }

    console.log(`   Verification tokens: ${analysis.verification.total} (${analysis.verification.active} active)`)
    console.log(`   Password reset tokens: ${analysis.passwordReset.total} (${analysis.passwordReset.active} active)`)

    return analysis
  }

  async generateStatistics() {
    console.log('\n📊 GENERATING STATISTICS...')
    
    // Database size and performance metrics
    const stats = {
      timestamp: new Date().toISOString(),
      tables: {
        users: await prisma.user.count(),
        accounts: await prisma.account.count(),
        sessions: await prisma.session.count(),
        verificationTokens: await prisma.verificationToken.count(),
        passwordResetTokens: await prisma.passwordResetToken.count()
      }
    }

    // Recent activity (last 24 hours)
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000)
    stats.recentActivity = {
      newUsers: await prisma.user.count({
        where: { createdAt: { gte: yesterday } }
      }),
      // Sessions don't have createdAt, so we'll count all sessions
      totalSessions: await prisma.session.count()
    }

    console.log(`   Total records: ${Object.values(stats.tables).reduce((a, b) => a + b, 0)}`)
    console.log(`   New users (24h): ${stats.recentActivity.newUsers}`)
    console.log(`   Total sessions: ${stats.recentActivity.totalSessions}`)

    return stats
  }

  printSummary(results) {
    console.log(`📊 Database Records: ${Object.values(results.statistics.tables).reduce((a, b) => a + b, 0)} total`)
    console.log(`👥 Users: ${results.users.total}`)
    console.log(`   - Admins: ${results.users.byRole.admin || 0}`)
    console.log(`   - Regular Users: ${results.users.byRole.user || 0}`)
    console.log(`   - Email Verified: ${results.users.byEmailVerification.verified}`)
    console.log(`🔗 Accounts: ${results.accounts.total}`)
    console.log(`🎫 Sessions: ${results.sessions.total} (${results.sessions.active} active)`)
    console.log(`🔑 Tokens: ${results.tokens.verification.total + results.tokens.passwordReset.total}`)
    console.log('\n✅ Database mart analysis complete!')
  }
}

// Execute the database check
const exporter = new DatabaseExporter()
exporter.checkDatabase().catch(console.error)
