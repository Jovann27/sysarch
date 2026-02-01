require('dotenv').config({ path: './backend/.env' });
const { exec } = require('child_process');

console.log('Loading environment variables...');
console.log('JWT_SECRET:', process.env.JWT_SECRET);
console.log('JWT_EXPIRE:', process.env.JWT_EXPIRE);
console.log('PORT:', process.env.PORT);
console.log('NODE_ENV:', process.env.NODE_ENV);

console.log('Starting backend server...');
exec('node backend/server.js', (error, stdout, stderr) => {
  if (error) {
    console.error(`Error starting server: ${error.message}`);
    return;
  }
  if (stderr) {
    console.error(`Server error: ${stderr}`);
    return;
  }
  console.log(`Server output: ${stdout}`);
});