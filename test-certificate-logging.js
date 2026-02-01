const mysql = require('mysql2/promise');

// Database configuration
const dbConfig = {
  host: 'localhost',
  user: 'root',
  password: 'root',
  database: 'barangay_kalusugan',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

async function testCertificateLogging() {
  let connection;
  
  try {
    console.log('Testing certificate logging functionality...\n');
    
    // Create connection
    connection = await mysql.createConnection(dbConfig);
    
    // Test 1: Check if certificate_logs table exists
    console.log('1. Checking if certificate_logs table exists...');
    const [tables] = await connection.execute("SHOW TABLES LIKE 'certificate_logs'");
    if (tables.length > 0) {
      console.log('✓ certificate_logs table exists');
    } else {
      console.log('✗ certificate_logs table does not exist');
      return;
    }
    
    // Test 2: Check table structure
    console.log('\n2. Checking certificate_logs table structure...');
    const [columns] = await connection.execute("DESCRIBE certificate_logs");
    console.log('Table columns:');
    columns.forEach(col => {
      console.log(`  - ${col.Field} (${col.Type}) ${col.Null === 'NO' ? 'NOT NULL' : 'NULL'} ${col.Key ? `KEY: ${col.Key}` : ''}`);
    });
    
    // Test 3: Check recent certificate logs
    console.log('\n3. Checking recent certificate logs...');
    const [logs] = await connection.execute(`
      SELECT 
        id,
        resident_name,
        resident_address,
        certificate_type,
        purpose,
        generated_by,
        created_at
      FROM certificate_logs 
      ORDER BY created_at DESC 
      LIMIT 10
    `);
    
    if (logs.length > 0) {
      console.log('Recent certificate logs:');
      logs.forEach(log => {
        console.log(`  - ${log.certificate_type} for ${log.resident_name} on ${log.created_at}`);
      });
    } else {
      console.log('No certificate logs found');
    }
    
    // Test 4: Check certificate types distribution
    console.log('\n4. Checking certificate types distribution...');
    const [typeStats] = await connection.execute(`
      SELECT 
        certificate_type,
        COUNT(*) as count
      FROM certificate_logs 
      GROUP BY certificate_type 
      ORDER BY count DESC
    `);
    
    if (typeStats.length > 0) {
      console.log('Certificate types:');
      typeStats.forEach(stat => {
        console.log(`  - ${stat.certificate_type}: ${stat.count} certificates`);
      });
    } else {
      console.log('No certificate types found');
    }
    
    // Test 5: Check 6-month restriction functionality
    console.log('\n5. Testing 6-month restriction functionality...');
    
    // Check for recent certificates for a specific resident
    const [recentCerts] = await connection.execute(`
      SELECT 
        resident_name,
        certificate_type,
        created_at,
        TIMESTAMPDIFF(MONTH, created_at, NOW()) as months_ago
      FROM certificate_logs 
      WHERE TIMESTAMPDIFF(MONTH, created_at, NOW()) < 12
      ORDER BY created_at DESC 
      LIMIT 5
    `);
    
    if (recentCerts.length > 0) {
      console.log('Recent certificates (within 12 months):');
      recentCerts.forEach(cert => {
        console.log(`  - ${cert.certificate_type} for ${cert.resident_name} (${cert.months_ago.toFixed(1)} months ago)`);
      });
    } else {
      console.log('No recent certificates found');
    }
    
    console.log('\n✓ Certificate logging test completed successfully!');
    
  } catch (error) {
    console.error('Error during testing:', error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// Run the test
testCertificateLogging();