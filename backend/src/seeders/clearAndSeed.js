const { getPool } = require('../config/database');
const { seedAllData } = require('./comprehensiveSeeder');

const clearAllData = async () => {
  const pool = getPool();

  try {
    console.log('🧹 Starting to clear all existing data...\n');

    // Disable foreign key checks temporarily to avoid constraint violations
    await pool.execute('SET FOREIGN_KEY_CHECKS = 0');

    // Clear all tables in the correct order (to avoid foreign key constraints)
    const tables = [
      'certificate_logs',
      'business_permits',
      'kasambahay_registrations',
      'barangay_inhabitants',
      'resident_details',
      'officials',
      'users'
    ];

    for (const table of tables) {
      try {
        await pool.execute(`DELETE FROM ${table}`);
        await pool.execute(`ALTER TABLE ${table} AUTO_INCREMENT = 1`);
        console.log(`   ✅ Cleared table: ${table}`);
      } catch (error) {
        console.error(`   ❌ Error clearing table ${table}:`, error.message);
      }
    }

    // Re-enable foreign key checks
    await pool.execute('SET FOREIGN_KEY_CHECKS = 1');

    console.log('\n🎉 All data cleared successfully!');
    return true;

  } catch (error) {
    console.error('❌ Error during data clearing:', error);
    // Re-enable foreign key checks in case of error
    try {
      await pool.execute('SET FOREIGN_KEY_CHECKS = 1');
    } catch (e) {
      console.error('Error re-enabling foreign key checks:', e.message);
    }
    throw error;
  }
};

const clearAndSeedAllData = async () => {
  try {
    console.log('🔄 Starting clear and seed process...\n');

    // Step 1: Clear all existing data
    await clearAllData();

    // Step 2: Seed new data
    await seedAllData();

    console.log('\n🎉 Clear and seed process completed successfully!');
    console.log('\n📊 Summary:');
    console.log('   ✅ All existing data removed');
    console.log('   ✅ New data seeded to all tables');

  } catch (error) {
    console.error('❌ Error during clear and seed process:', error);
    throw error;
  }
};

// Run if called directly
if (require.main === module) {
  clearAndSeedAllData()
    .then(() => {
      console.log('\n🎉 Clear and seed completed successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n💥 Clear and seed failed:', error);
      process.exit(1);
    });
}

module.exports = { clearAllData, clearAndSeedAllData };