#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

class TestAutomation {
  constructor() {
    this.results = {
      timestamp: new Date().toISOString(),
      tests: {},
      coverage: {},
      performance: {},
      errors: []
    };
  }

  async runAllTests() {
    console.log('🚀 Starting automated test suite...\n');
    
    try {
      await this.runUnitTests();
      await this.runIntegrationTests();
      await this.runE2ETests();
      await this.runPerformanceTests();
      await this.runSecurityTests();
      await this.generateReport();
      
      console.log('\n✅ All tests completed successfully!');
      return true;
    } catch (error) {
      console.error('\n❌ Test automation failed:', error.message);
      this.results.errors.push(error.message);
      await this.generateReport();
      return false;
    }
  }

  async runUnitTests() {
    console.log('📋 Running unit tests...');
    try {
      const output = execSync('npm run test:unit -- --coverage --json', { 
        encoding: 'utf8',
        stdio: 'pipe'
      });
      
      this.results.tests.unit = {
        status: 'passed',
        output: output,
        timestamp: new Date().toISOString()
      };
      
      console.log('✅ Unit tests passed');
    } catch (error) {
      this.results.tests.unit = {
        status: 'failed',
        error: error.message,
        timestamp: new Date().toISOString()
      };
      throw error;
    }
  }

  async runIntegrationTests() {
    console.log('🔗 Running integration tests...');
    try {
      const output = execSync('npm run test:integration -- --json', { 
        encoding: 'utf8',
        stdio: 'pipe'
      });
      
      this.results.tests.integration = {
        status: 'passed',
        output: output,
        timestamp: new Date().toISOString()
      };
      
      console.log('✅ Integration tests passed');
    } catch (error) {
      this.results.tests.integration = {
        status: 'failed',
        error: error.message,
        timestamp: new Date().toISOString()
      };
      throw error;
    }
  }

  async runE2ETests() {
    console.log('🌐 Running E2E tests...');
    try {
      const output = execSync('npm run test:e2e -- --json', { 
        encoding: 'utf8',
        stdio: 'pipe'
      });
      
      this.results.tests.e2e = {
        status: 'passed',
        output: output,
        timestamp: new Date().toISOString()
      };
      
      console.log('✅ E2E tests passed');
    } catch (error) {
      this.results.tests.e2e = {
        status: 'failed',
        error: error.message,
        timestamp: new Date().toISOString()
      };
      throw error;
    }
  }

  async runPerformanceTests() {
    console.log('⚡ Running performance tests...');
    try {
      const output = execSync('node src/__tests__/performance/load-test.js', { 
        encoding: 'utf8',
        stdio: 'pipe'
      });
      
      this.results.performance = {
        status: 'completed',
        output: output,
        timestamp: new Date().toISOString()
      };
      
      console.log('✅ Performance tests completed');
    } catch (error) {
      this.results.performance = {
        status: 'failed',
        error: error.message,
        timestamp: new Date().toISOString()
      };
      console.log('⚠️ Performance tests failed (non-critical)');
    }
  }

  async runSecurityTests() {
    console.log('🔒 Running security tests...');
    try {
      const output = execSync('npm audit --json', { 
        encoding: 'utf8',
        stdio: 'pipe'
      });
      
      this.results.tests.security = {
        status: 'completed',
        output: output,
        timestamp: new Date().toISOString()
      };
      
      console.log('✅ Security audit completed');
    } catch (error) {
      this.results.tests.security = {
        status: 'failed',
        error: error.message,
        timestamp: new Date().toISOString()
      };
      console.log('⚠️ Security audit found issues');
    }
  }

  async generateReport() {
    console.log('📊 Generating test report...');
    
    const reportPath = path.join(process.cwd(), 'test-reports');
    if (!fs.existsSync(reportPath)) {
      fs.mkdirSync(reportPath, { recursive: true });
    }

    // Generate JSON report
    const jsonReport = JSON.stringify(this.results, null, 2);
    fs.writeFileSync(path.join(reportPath, 'test-results.json'), jsonReport);

    // Generate HTML report
    const htmlReport = this.generateHTMLReport();
    fs.writeFileSync(path.join(reportPath, 'test-report.html'), htmlReport);

    // Generate JUnit XML for CI/CD
    const junitReport = this.generateJUnitReport();
    fs.writeFileSync(path.join(reportPath, 'junit.xml'), junitReport);

    console.log(`📁 Test reports generated in: ${reportPath}`);
  }

  generateHTMLReport() {
    return `
<!DOCTYPE html>
<html>
<head>
    <title>Test Automation Report</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .header { background: #f4f4f4; padding: 20px; border-radius: 5px; }
        .test-section { margin: 20px 0; padding: 15px; border: 1px solid #ddd; border-radius: 5px; }
        .passed { background: #d4edda; border-color: #c3e6cb; }
        .failed { background: #f8d7da; border-color: #f5c6cb; }
        .timestamp { color: #666; font-size: 0.9em; }
    </style>
</head>
<body>
    <div class="header">
        <h1>🧪 Test Automation Report</h1>
        <p class="timestamp">Generated: ${this.results.timestamp}</p>
    </div>

    ${Object.entries(this.results.tests).map(([testType, result]) => `
        <div class="test-section ${result.status === 'passed' ? 'passed' : 'failed'}">
            <h2>${testType.toUpperCase()} Tests</h2>
            <p><strong>Status:</strong> ${result.status}</p>
            <p><strong>Timestamp:</strong> ${result.timestamp}</p>
            ${result.error ? `<p><strong>Error:</strong> ${result.error}</p>` : ''}
        </div>
    `).join('')}

    ${this.results.errors.length > 0 ? `
        <div class="test-section failed">
            <h2>❌ Errors</h2>
            <ul>
                ${this.results.errors.map(error => `<li>${error}</li>`).join('')}
            </ul>
        </div>
    ` : ''}
</body>
</html>`;
  }

  generateJUnitReport() {
    const totalTests = Object.values(this.results.tests).length;
    const passedTests = Object.values(this.results.tests).filter(t => t.status === 'passed').length;
    const failedTests = totalTests - passedTests;

    return `<?xml version="1.0" encoding="UTF-8"?>
<testsuites>
    <testsuite name="Test Automation" tests="${totalTests}" failures="${failedTests}" time="0">
        ${Object.entries(this.results.tests).map(([testType, result]) => `
            <testcase name="${testType}" classname="TestAutomation">
                ${result.status === 'failed' ? `<failure message="${result.error}"></failure>` : ''}
            </testcase>
        `).join('')}
    </testsuite>
</testsuites>`;
  }
}

// Run automation if called directly
if (require.main === module) {
  const automation = new TestAutomation();
  automation.runAllTests()
    .then(success => process.exit(success ? 0 : 1))
    .catch(error => {
      console.error('Automation failed:', error);
      process.exit(1);
    });
}

module.exports = TestAutomation;
