// Test script to verify data transformation logic
const testData = {
  success: true,
  data: {
    age_distribution: [
      { age_group: "25-34", count: 1 },
      { age_group: "35-44", count: 13 }
    ],
    religion_distribution: [
      { religion: "Catholic", count: 14 }
    ],
    gender_distribution: [
      { gender: "Male", count: 13 },
      { gender: "Female", count: 1 }
    ],
    civil_status_distribution: [
      { civil_status: "Married", count: 13 },
      { civil_status: "Single", count: 1 }
    ]
  }
};

// Transform the API response to match frontend expectations
const transformedData = {
  gender: testData.data.gender_distribution?.map(item => ({
    name: item.gender,
    count: item.count
  })) || [],
  age: testData.data.age_distribution || [],
  religion: testData.data.religion_distribution?.map(item => ({
    name: item.religion,
    count: item.count
  })) || [],
  civil_status: testData.data.civil_status_distribution?.map(item => ({
    civil_status: item.civil_status,
    count: item.count
  })) || []
};

console.log('Transformed Data:', JSON.stringify(transformedData, null, 2));

// Verify the transformation
console.log('\nVerification:');
console.log('Gender data:', transformedData.gender);
console.log('Age data:', transformedData.age);
console.log('Religion data:', transformedData.religion);
console.log('Civil Status data:', transformedData.civil_status);

// Check if civil_status has the expected structure
if (transformedData.civil_status.length > 0) {
  console.log('\n✅ Civil Status data structure is correct');
  console.log('First item:', transformedData.civil_status[0]);
} else {
  console.log('\n❌ Civil Status data is empty');
}