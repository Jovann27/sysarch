const db = require('./src/config/database');

db.testConnection()
  .then(result => {
    console.log('Database connection test result:', result);
  })
  .catch(error => {
    console.error('Database connection error:', error);
  });