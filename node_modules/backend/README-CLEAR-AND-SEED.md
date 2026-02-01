# Clear and Seed Database Utility

This utility allows you to completely clear all existing data from the database and seed it with fresh sample data.

## Overview

The clear and seed process:
1. **Clears all existing data** from all tables in the database
2. **Seeds fresh sample data** to all tables for testing and development

## Files Created

- `src/seeders/clearAndSeed.js` - Main clear and seed functionality
- `clear-and-seed.js` - Standalone script for easy execution
- Updated `package.json` with new npm script

## Usage

### Method 1: Direct Node Execution (Recommended)
```bash
node backend/clear-and-seed.js
```

### Method 2: Using npm script
```bash
cd backend
npm run clear-and-seed
```

## What Gets Cleared

The following tables are cleared in the correct order to avoid foreign key constraint issues:

1. `certificate_logs`
2. `business_permits`
3. `kasambahay_registrations` (if exists)
4. `barangay_inhabitants`
5. `resident_details`
6. `officials`
7. `users`

## What Gets Seeded

After clearing, the following sample data is created:

### Users (3 records)
- **admin** / admin123 (Admin role)
- **staff1** / staff123 (Staff role)
- **staff2** / staff123 (Staff role)

### Officials (12 records)
Complete barangay official roster including:
- Punong Barangay
- 7 Barangay Kagawads with different committees
- SK Chairman
- Barangay Secretary
- Barangay Treasurer
- BPSO Executive Officer

### Resident Details (10 records)
Sample residents with various:
- Personal information
- Employment statuses
- Certificate types needed
- Residency details

### Barangay Inhabitants (10 records)
Population records with:
- Household information
- Family relationships
- Health and housing data

### Kasambahay Registrations (5 records)
Household helper registrations with:
- Employer information
- Employment details
- Required documentation

### Business Permits (5 records)
Business clearance records with:
- Business information
- Application details
- Payment information

## Troubleshooting

### Database Connection Issues
If the script fails with database connection errors:

1. **Check .env file** in the backend directory:
   ```
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=barangay_db
   DB_PORT=3306
   ```

2. **Verify MySQL server** is running

3. **Check database exists** and credentials are correct

### Foreign Key Constraint Issues
The script automatically disables foreign key checks during clearing to prevent constraint violations, then re-enables them afterward.

### Table Not Found Errors
If a table doesn't exist (like `kasambahay_registrations`), the script will log the error but continue with the remaining operations.

## When to Use

- **Development reset**: Start fresh during development
- **Testing**: Reset database state for testing
- **Demo preparation**: Prepare clean data for demonstrations
- **Data corruption**: Recover from corrupted data

## Important Notes

- **This operation is irreversible** - all existing data will be permanently deleted
- **Always backup** important data before running
- **Use with caution** in production environments
- The script is designed for development and testing purposes

## Default Credentials

After seeding, use these default credentials:

**Admin Account:**
- Username: `admin`
- Password: `admin123`

**Staff Accounts:**
- Username: `staff1` / `staff2`
- Password: `staff123`

## Next Steps

After running the clear and seed operation:

1. **Start the backend server**: `npm start`
2. **Start the frontend**: `cd frontend && npm start`
3. **Access the application** through your browser
4. **Log in** using the default credentials above