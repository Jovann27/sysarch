const ResidentDetails = require('./src/models/ResidentDetails');

(async () => {
  try {
    const stats = await ResidentDetails.getStats();
    const total = Number(stats.total) || 0;
    const [age, religion, gender, civil] = await Promise.all([
      ResidentDetails.getAgeDistribution(),
      ResidentDetails.getReligionDistribution(),
      ResidentDetails.getGenderDistribution(),
      ResidentDetails.getCivilStatusDistribution()
    ]);

    const sum = arr => (arr || []).reduce((s, a) => s + Number((a && a.count) || 0), 0);

    const sums = {
      age: sum(age),
      religion: sum(religion),
      gender: sum(gender),
      civil_status: sum(civil)
    };

    const mismatches = {
      age: total - sums.age,
      religion: total - sums.religion,
      gender: total - sums.gender,
      civil_status: total - sums.civil_status
    };

    console.log('Total population from DB:', total);
    console.log('Distribution sums:', sums);
    console.log('Mismatches (total - distribution_sum):', mismatches);

    const valid = Object.values(mismatches).every(x => x === 0);
    if (!valid) {
      console.error('Distribution mismatches detected. See mismatches above.');
      process.exit(2);
    }

    console.log('✅ All distributions sum to total population.');
    process.exit(0);
  } catch (err) {
    console.error('Error running distribution test:', err);
    process.exit(1);
  }
})();