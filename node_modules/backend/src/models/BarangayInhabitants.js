const BaseModel = require('./BaseModel');

class BarangayInhabitants extends BaseModel {
  constructor() {
    super('barangay_inhabitants');
  }

  async getRecentRecords(limit = 50) {
    const sql = `
      SELECT
        *,
        CONCAT(first_name, ' ', COALESCE(middle_name, ''), ' ', last_name, COALESCE(CONCAT(' ', qualifier), '')) as name,
        'Barangay Inhabitants Record' as type,
        relationship_to_head as category,
        created_at as date_issued
      FROM barangay_inhabitants
      ORDER BY created_at DESC
      LIMIT ?
    `;
    const [rows] = await this.pool.execute(sql, [limit]);
    return rows;
  }

  async getAllRecords(limit = 50) {
    const sql = `
      SELECT
        *,
        CONCAT(first_name, ' ', COALESCE(middle_name, ''), ' ', last_name, COALESCE(CONCAT(' ', qualifier), '')) as name,
        'Barangay Inhabitants Record' as type,
        relationship_to_head as category,
        created_at as date_issued
      FROM barangay_inhabitants
      ORDER BY created_at DESC
      LIMIT ?
    `;
    const [rows] = await this.pool.execute(sql, [limit]);
    return rows;
  }

  async searchByName(name, limit = 20) {
    const sql = `
      SELECT
        *,
        CONCAT(first_name, ' ', COALESCE(middle_name, ''), ' ', last_name, COALESCE(CONCAT(' ', qualifier), '')) as name,
        'Barangay Inhabitants Record' as type,
        relationship_to_head as category,
        created_at as date_issued
      FROM barangay_inhabitants
      WHERE CONCAT(first_name, ' ', last_name) LIKE ?
      ORDER BY created_at DESC
      LIMIT ?
    `;
    const [rows] = await this.pool.execute(sql, [`%${name}%`, limit]);
    return rows;
  }

  async getStats() {
    const sql = `
      SELECT
        COUNT(*) as total,
        COUNT(CASE WHEN gender = 'Male' THEN 1 END) as male_count,
        COUNT(CASE WHEN gender = 'Female' THEN 1 END) as female_count,
        AVG(years_residing) as avg_years_residing,
        COUNT(CASE WHEN registered_voter = 'Yes' THEN 1 END) as voter_count,
        COUNT(CASE WHEN kasambahay = 1 THEN 1 END) as kasambahay_count
      FROM barangay_inhabitants
    `;
    const [rows] = await this.pool.execute(sql);
    return rows[0];
  }

  async getByHousehold(householdNo) {
    const [rows] = await this.pool.execute(
      'SELECT * FROM barangay_inhabitants WHERE household_no = ? ORDER BY relationship_to_head',
      [householdNo]
    );
    return rows;
  }

  async getWithCertificateHistory(residentId) {
    const ResidentDetails = require('./ResidentDetails');
    const Kasambahay = require('./Kasambahay');
    const BusinessPermit = require('./BusinessPermit');
    const CertificateLog = require('./CertificateLog');

    // Get resident details
    const resident = await this.findById(residentId);
    if (!resident) return null;

    // Get certificate history from different sources
    const personalCertificates = await ResidentDetails.getByResidentId(residentId);
    const kasambahayCertificates = await Kasambahay.getByResidentId(residentId);
    const businessCertificates = await BusinessPermit.getByResidentId(residentId);
    
    // Get certificate history from certificate_logs table
    const [certificateLogs] = await CertificateLog.pool.execute(`
      SELECT 
        id,
        resident_name as name,
        resident_address as address,
        certificate_type as type,
        certificate_type as category,
        created_at as date_issued,
        'certificate_logs' as source
      FROM certificate_logs 
      WHERE resident_id = ? 
      ORDER BY created_at DESC
    `, [residentId]);
    
    const certificateHistory = [
      ...personalCertificates.map(cert => ({ ...cert, source: 'personal_details' })),
      ...kasambahayCertificates.map(cert => ({ ...cert, source: 'kasambahay' })),
      ...businessCertificates.map(cert => ({ ...cert, source: 'business_permit' })),
      ...certificateLogs
    ].sort((a, b) => new Date(b.date_issued) - new Date(a.date_issued));

    return {
      resident,
      certificateHistory
    };
  }

  async getAgeDistribution() {
    const sql = `
      SELECT
        CASE
          WHEN age IS NULL THEN 'Unknown'
          WHEN age BETWEEN 0 AND 17 THEN '0-17'
          WHEN age BETWEEN 18 AND 24 THEN '18-24'
          WHEN age BETWEEN 25 AND 34 THEN '25-34'
          WHEN age BETWEEN 35 AND 44 THEN '35-44'
          WHEN age BETWEEN 45 AND 54 THEN '45-54'
          WHEN age BETWEEN 55 AND 64 THEN '55-64'
          ELSE '65+'
        END as age_group,
        COUNT(*) as count
      FROM barangay_inhabitants
      GROUP BY
        CASE
          WHEN age IS NULL THEN 'Unknown'
          WHEN age BETWEEN 0 AND 17 THEN '0-17'
          WHEN age BETWEEN 18 AND 24 THEN '18-24'
          WHEN age BETWEEN 25 AND 34 THEN '25-34'
          WHEN age BETWEEN 35 AND 44 THEN '35-44'
          WHEN age BETWEEN 45 AND 54 THEN '45-54'
          WHEN age BETWEEN 55 AND 64 THEN '55-64'
          ELSE '65+'
        END
      ORDER BY
        CASE
          WHEN age_group = '0-17' THEN 1
          WHEN age_group = '18-24' THEN 2
          WHEN age_group = '25-34' THEN 3
          WHEN age_group = '35-44' THEN 4
          WHEN age_group = '45-54' THEN 5
          WHEN age_group = '55-64' THEN 6
          WHEN age_group = '65+' THEN 7
          ELSE 8
        END
    `;
    const [rows] = await this.pool.execute(sql);
    return rows;
  }

  async getReligionDistribution() {
    const sql = `
      SELECT
        COALESCE(NULLIF(TRIM(religion), ''), 'Unknown') as religion,
        COUNT(*) as count
      FROM barangay_inhabitants
      GROUP BY COALESCE(NULLIF(TRIM(religion), ''), 'Unknown')
      ORDER BY count DESC
    `;
    const [rows] = await this.pool.execute(sql);
    return rows;
  }

  async getGenderDistribution() {
    const sql = `
      SELECT
        COALESCE(NULLIF(TRIM(gender), ''), 'Unknown') as gender,
        COUNT(*) as count
      FROM barangay_inhabitants
      GROUP BY COALESCE(NULLIF(TRIM(gender), ''), 'Unknown')
      ORDER BY count DESC
    `;
    const [rows] = await this.pool.execute(sql);
    return rows;
  }

  async getSectoralDistribution() {
    const sql = `
      SELECT
        'Kasambahay' as category,
        COUNT(CASE WHEN kasambahay = 1 THEN 1 END) as count
      FROM barangay_inhabitants
      UNION ALL
      SELECT
        'PWD' as category,
        COUNT(CASE WHEN pwd = 1 THEN 1 END) as count
      FROM barangay_inhabitants
      UNION ALL
      SELECT
        'Senior Citizen' as category,
        COUNT(CASE WHEN age >= 60 THEN 1 END) as count
      FROM barangay_inhabitants
    `;
    const [rows] = await this.pool.execute(sql);
    return rows;
  }

  async getResidentialDistribution() {
    const sql = `
      SELECT
        CASE
          WHEN tenant = 1 THEN 'Temporary (Tenant)'
          WHEN living_with_relative = 1 THEN 'Permanent (Living with Relative)'
          WHEN house_owner = 1 THEN 'Permanent (House Owner)'
          ELSE 'Other'
        END as residential_status,
        COUNT(*) as count
      FROM barangay_inhabitants
      GROUP BY
        CASE
          WHEN tenant = 1 THEN 'Temporary (Tenant)'
          WHEN living_with_relative = 1 THEN 'Permanent (Living with Relative)'
          WHEN house_owner = 1 THEN 'Permanent (House Owner)'
          ELSE 'Other'
        END
      ORDER BY count DESC
    `;
    const [rows] = await this.pool.execute(sql);
    return rows;
  }

  async getCivilStatusDistribution() {
    const sql = `
      SELECT
        COALESCE(NULLIF(TRIM(civil_status), ''), 'Unknown') as civil_status,
        COUNT(*) as count
      FROM barangay_inhabitants
      GROUP BY COALESCE(NULLIF(TRIM(civil_status), ''), 'Unknown')
      ORDER BY count DESC
    `;
    const [rows] = await this.pool.execute(sql);
    return rows;
  }
}

module.exports = new BarangayInhabitants();
