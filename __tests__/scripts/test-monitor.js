#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');

class TestMonitor {
  constructor() {
    this.config = {
      email: {
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT,
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      },
      slack: {
        webhook: process.env.SLACK_WEBHOOK_URL
      },
      thresholds: {
        testFailureRate: 0.1, // 10%
        performanceLatency: 1000, // 1 second
        coverageThreshold: 80 // 80%
      }
    };
  }

  async monitorTests() {
    console.log('🔍 Monitoring test results...');
    
    try {
      const results = await this.loadTestResults();
      const analysis = await this.analyzeResults(results);
      
      if (analysis.alerts.length > 0) {
        await this.sendAlerts(analysis);
      }
      
      await this.updateDashboard(analysis);
      console.log('✅ Monitoring completed');
      
    } catch (error) {
      console.error('❌ Monitoring failed:', error);
      await this.sendErrorAlert(error);
    }
  }

  async loadTestResults() {
    const resultsPath = path.join(process.cwd(), 'test-results');
    const files = fs.readdirSync(resultsPath);
    
    const results = {};
    
    for (const file of files) {
      if (file.endsWith('.json')) {
        const filePath = path.join(resultsPath, file);
        const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        results[file] = data;
      }
    }
    
    return results;
  }

  async analyzeResults(results) {
    const analysis = {
      timestamp: new Date().toISOString(),
      alerts: [],
      metrics: {},
      health: 'healthy'
    };

    // Analyze test results
    for (const [filename, result] of Object.entries(results)) {
      if (result.tests) {
        const testAnalysis = this.analyzeTestResults(result.tests);
        analysis.metrics[filename] = testAnalysis;
        
        if (testAnalysis.failureRate > this.config.thresholds.testFailureRate) {
          analysis.alerts.push({
            type: 'test_failure',
            severity: 'high',
            message: `High test failure rate: ${(testAnalysis.failureRate * 100).toFixed(1)}%`,
            file: filename
          });
        }
      }
    }

    // Analyze performance
    if (results.performance) {
      const perfAnalysis = this.analyzePerformance(results.performance);
      analysis.metrics.performance = perfAnalysis;
      
      if (perfAnalysis.averageLatency > this.config.thresholds.performanceLatency) {
        analysis.alerts.push({
          type: 'performance',
          severity: 'medium',
          message: `High latency detected: ${perfAnalysis.averageLatency}ms`,
          file: 'performance'
        });
      }
    }

    // Analyze coverage
    if (results.coverage) {
      const coverageAnalysis = this.analyzeCoverage(results.coverage);
      analysis.metrics.coverage = coverageAnalysis;
      
      if (coverageAnalysis.overall < this.config.thresholds.coverageThreshold) {
        analysis.alerts.push({
          type: 'coverage',
          severity: 'low',
          message: `Low test coverage: ${coverageAnalysis.overall}%`,
          file: 'coverage'
        });
      }
    }

    // Set overall health
    if (analysis.alerts.some(alert => alert.severity === 'high')) {
      analysis.health = 'critical';
    } else if (analysis.alerts.some(alert => alert.severity === 'medium')) {
      analysis.health = 'warning';
    }

    return analysis;
  }

  analyzeTestResults(tests) {
    const totalTests = Object.keys(tests).length;
    const failedTests = Object.values(tests).filter(t => t.status === 'failed').length;
    
    return {
      totalTests,
      failedTests,
      passedTests: totalTests - failedTests,
      failureRate: failedTests / totalTests,
      successRate: (totalTests - failedTests) / totalTests
    };
  }

  analyzePerformance(performance) {
    // Analyze performance metrics
    return {
      averageLatency: performance.latency?.average || 0,
      requestsPerSecond: performance.requests?.average || 0,
      errorRate: performance.errors || 0
    };
  }

  analyzeCoverage(coverage) {
    // Analyze coverage metrics
    return {
      overall: coverage.overall || 0,
      lines: coverage.lines || 0,
      functions: coverage.functions || 0,
      branches: coverage.branches || 0
    };
  }

  async sendAlerts(analysis) {
    console.log(`📧 Sending ${analysis.alerts.length} alerts...`);
    
    // Send email alerts
    if (this.config.email.host) {
      await this.sendEmailAlert(analysis);
    }
    
    // Send Slack alerts
    if (this.config.slack.webhook) {
      await this.sendSlackAlert(analysis);
    }
  }

  async sendEmailAlert(analysis) {
    const transporter = nodemailer.createTransporter(this.config.email);
    
    const subject = `Test Alert: ${analysis.health.toUpperCase()} - ${analysis.alerts.length} issues`;
    const html = this.generateEmailHTML(analysis);
    
    await transporter.sendMail({
      from: this.config.email.auth.user,
      to: process.env.ALERT_EMAIL,
      subject,
      html
    });
  }

  async sendSlackAlert(analysis) {
    const payload = {
      text: `🚨 Test Alert: ${analysis.health.toUpperCase()}`,
      attachments: analysis.alerts.map(alert => ({
        color: alert.severity === 'high' ? 'danger' : 
               alert.severity === 'medium' ? 'warning' : 'good',
        title: alert.type.replace('_', ' ').toUpperCase(),
        text: alert.message,
        footer: alert.file
      }))
    };
    
    // Send to Slack webhook
    const response = await fetch(this.config.slack.webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    
    if (!response.ok) {
      throw new Error(`Slack alert failed: ${response.statusText}`);
    }
  }

  generateEmailHTML(analysis) {
    return `
    <html>
    <head>
        <style>
            body { font-family: Arial, sans-serif; }
            .header { background: #f4f4f4; padding: 20px; }
            .alert { margin: 10px 0; padding: 15px; border-radius: 5px; }
            .high { background: #f8d7da; border-left: 5px solid #dc3545; }
            .medium { background: #fff3cd; border-left: 5px solid #ffc107; }
            .low { background: #d1ecf1; border-left: 5px solid #17a2b8; }
        </style>
    </head>
    <body>
        <div class="header">
            <h1>🧪 Test Monitoring Alert</h1>
            <p><strong>Status:</strong> ${analysis.health.toUpperCase()}</p>
            <p><strong>Time:</strong> ${analysis.timestamp}</p>
        </div>
        
        <h2>Alerts (${analysis.alerts.length})</h2>
        ${analysis.alerts.map(alert => `
            <div class="alert ${alert.severity}">
                <h3>${alert.type.replace('_', ' ').toUpperCase()}</h3>
                <p>${alert.message}</p>
                <p><em>File: ${alert.file}</em></p>
            </div>
        `).join('')}
        
        <h2>Metrics</h2>
        <pre>${JSON.stringify(analysis.metrics, null, 2)}</pre>
    </body>
    </html>`;
  }

  async updateDashboard(analysis) {
    const dashboardPath = path.join(process.cwd(), 'test-results', 'dashboard.json');
    fs.writeFileSync(dashboardPath, JSON.stringify(analysis, null, 2));
    console.log('📊 Dashboard updated');
  }

  async sendErrorAlert(error) {
    console.error('❌ Sending error alert:', error.message);
    // Implement error alerting logic
  }
}

// Run monitoring if called directly
if (require.main === module) {
  const monitor = new TestMonitor();
  monitor.monitorTests()
    .then(() => process.exit(0))
    .catch(error => {
      console.error('Monitoring failed:', error);
      process.exit(1);
    });
}

module.exports = TestMonitor;
