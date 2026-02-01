#!/usr/bin/env node

/**
 * Clear and Seed Script for Barangay Kalusugan System
 * 
 * This script clears all existing data from the database and seeds it with fresh sample data.
 * 
 * Usage: node clear-and-seed.js
 */

const { clearAndSeedAllData } = require('./src/seeders/clearAndSeed');

console.log('🧹 Barangay Kalusugan System - Clear and Seed Utility');
console.log('=====================================================\n');

clearAndSeedAllData()
  .then(() => {
    console.log('\n✅ Operation completed successfully!');
    console.log('\n📋 Summary:');
    console.log('   • All existing data has been removed');
    console.log('   • Fresh sample data has been seeded');
    console.log('   • Database is ready for use');
    console.log('\n🎯 Next Steps:');
    console.log('   • Start the backend server: npm start');
    console.log('   • Access the application through the frontend');
    console.log('   • Default admin credentials: admin / admin123');
    console.log('   • Default staff credentials: staff1 / staff123');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Operation failed:', error.message);
    console.error('\n🔧 Troubleshooting:');
    console.error('   • Check database connection settings in .env');
    console.error('   • Ensure MySQL server is running');
    console.error('   • Verify database name and credentials');
    process.exit(1);
  });