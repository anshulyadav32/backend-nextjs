#!/usr/bin/env node

const cron = require('node-cron');
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

class ScheduledTestRunner {
  constructor() {
    this.isRunning = false;
    this.testHistory = [];
    this.loadHistory();
  }

  start() {
    console.log('🕐 Starting scheduled test runner...');
    
    // Run tests every hour
    cron.schedule('0 * * * *', () => {
      this.runScheduledTests('hourly');
    });

    // Run full test suite daily at 2 AM
    cron.schedule('0 2 * * *', () => {
      this.runScheduledTests('daily');
    });

    // Run performance tests weekly on Sunday at 3 AM
    cron.schedule('0 3 * * 0', () => {
      this.runScheduledTests('weekly');
    });

    console.log('✅ Scheduled test runner started');
    console.log('📅 Test schedules:');
    console.log('  - Hourly: Basic tests');
    console.log('  - Daily: Full test suite (2 AM)');
    console.log('  - Weekly: Performance tests (Sunday 3 AM)');
  }

  async runScheduledTests(type) {
    if (this.isRunning) {
      console.log('⏳ Tests already running, skipping...');
      return;
    }

    this.isRunning = true;
    const startTime = new Date();

    try {
      console.log(`\n🚀 Running ${type} scheduled tests...`);
      
      let command;
      switch (type) {
        case 'hourly':
          command = 'npm run test:unit';
          break;
        case 'daily':
          command = 'npm run test:all';
          break;
        case 'weekly':
          command = 'npm run test:performance';
          break;
        default:
          command = 'npm run test:unit';
      }

      const output = execSync(command, { 
        encoding: 'utf8',
        stdio: 'pipe'
      });

      const result = {
        type,
        status: 'passed',
        startTime: startTime.toISOString(),
        endTime: new Date().toISOString(),
        duration: Date.now() - startTime.getTime(),
        output: output.substring(0, 1000) // Limit output size
      };

      this.testHistory.push(result);
      this.saveHistory();
      
      console.log(`✅ ${type} tests completed successfully`);
      
      // Send notification if tests passed
      await this.sendNotification(result);

    } catch (error) {
      const result = {
        type,
        status: 'failed',
        startTime: startTime.toISOString(),
        endTime: new Date().toISOString(),
        duration: Date.now() - startTime.getTime(),
        error: error.message,
        output: error.stdout || ''
      };

      this.testHistory.push(result);
      this.saveHistory();
      
      console.error(`❌ ${type} tests failed:`, error.message);
      
      // Send alert notification
      await this.sendAlert(result);

    } finally {
      this.isRunning = false;
    }
  }

  async sendNotification(result) {
    // Implement notification logic (email, Slack, etc.)
    console.log(`📧 Sending success notification for ${result.type} tests`);
  }

  async sendAlert(result) {
    // Implement alert logic
    console.log(`🚨 Sending failure alert for ${result.type} tests`);
  }

  loadHistory() {
    const historyPath = path.join(process.cwd(), 'test-results', 'test-history.json');
    if (fs.existsSync(historyPath)) {
      try {
        this.testHistory = JSON.parse(fs.readFileSync(historyPath, 'utf8'));
      } catch (error) {
        console.warn('Failed to load test history:', error.message);
        this.testHistory = [];
      }
    }
  }

  saveHistory() {
    const historyPath = path.join(process.cwd(), 'test-results', 'test-history.json');
    const historyDir = path.dirname(historyPath);
    
    if (!fs.existsSync(historyDir)) {
      fs.mkdirSync(historyDir, { recursive: true });
    }
    
    // Keep only last 100 test runs
    if (this.testHistory.length > 100) {
      this.testHistory = this.testHistory.slice(-100);
    }
    
    fs.writeFileSync(historyPath, JSON.stringify(this.testHistory, null, 2));
  }

  getStats() {
    const total = this.testHistory.length;
    const passed = this.testHistory.filter(r => r.status === 'passed').length;
    const failed = total - passed;
    
    const last24Hours = this.testHistory.filter(r => {
      const runTime = new Date(r.startTime);
      const now = new Date();
      return (now - runTime) < 24 * 60 * 60 * 1000;
    });

    return {
      total,
      passed,
      failed,
      successRate: total > 0 ? (passed / total * 100).toFixed(1) : 0,
      last24Hours: last24Hours.length,
      recentFailures: last24Hours.filter(r => r.status === 'failed').length
    };
  }

  generateReport() {
    const stats = this.getStats();
    const report = {
      generated: new Date().toISOString(),
      stats,
      recentRuns: this.testHistory.slice(-10),
      trends: this.analyzeTrends()
    };

    const reportPath = path.join(process.cwd(), 'test-results', 'scheduled-report.json');
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    
    console.log('\n📊 Scheduled Test Report:');
    console.log(`  Total runs: ${stats.total}`);
    console.log(`  Success rate: ${stats.successRate}%`);
    console.log(`  Last 24h runs: ${stats.last24Hours}`);
    console.log(`  Recent failures: ${stats.recentFailures}`);
  }

  analyzeTrends() {
    const lastWeek = this.testHistory.filter(r => {
      const runTime = new Date(r.startTime);
      const now = new Date();
      return (now - runTime) < 7 * 24 * 60 * 60 * 1000;
    });

    const dailyStats = {};
    lastWeek.forEach(run => {
      const date = new Date(run.startTime).toDateString();
      if (!dailyStats[date]) {
        dailyStats[date] = { total: 0, passed: 0 };
      }
      dailyStats[date].total++;
      if (run.status === 'passed') {
        dailyStats[date].passed++;
      }
    });

    return dailyStats;
  }
}

// CLI interface
const runner = new ScheduledTestRunner();

if (process.argv.includes('--start')) {
  runner.start();
} else if (process.argv.includes('--stats')) {
  runner.generateReport();
} else if (process.argv.includes('--run')) {
  const type = process.argv[process.argv.indexOf('--run') + 1] || 'hourly';
  runner.runScheduledTests(type);
} else {
  console.log('Usage:');
  console.log('  --start     Start the scheduled test runner');
  console.log('  --stats     Generate statistics report');
  console.log('  --run TYPE  Run tests immediately (hourly|daily|weekly)');
}
