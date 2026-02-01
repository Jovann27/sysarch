const BaseModel = require('./BaseModel');

class ResidentDetails extends BaseModel {
  constructor() {
    super('resident_details');
  }

  async checkDuplicate(firstName, lastName, age, dateOfBirth) {
    const sql = `
      SELECT id FROM resident_details
      WHERE first_name = ? AND last_name = ? AND age = ? AND date_of_birth = ?
    `;
    const [rows] = await this.pool.execute(sql, [firstName, lastName, age, dateOfBirth]);
    return rows.length > 0;
  }

  async create(data) {
    // Check for duplicate before creating
    const isDuplicate = await this.checkDuplicate(
      data.first_name,
      data.last_name,
      data.age,
      data.date_of_birth
    );

    if (isDuplicate) {
      throw new Error('A resident with the same name, age, and birthdate already exists');
    }

    // Proceed with creation if no duplicate
    return super.create(data);
  }

  async getRecentRecords(limit = 50) {
    const sql = `
      SELECT
        id,
        CONCAT(first_name, ' ', COALESCE(middle_name, ''), ' ', last_name, COALESCE(CONCAT(' ', suffix), '')) as full_name,
        address,
        certificate_type as type,
        purpose,
        created_at as date_issued
      FROM resident_details
      ORDER BY created_at DESC
      LIMIT ?
    `;
    const [rows] = await this.pool.execute(sql, [limit]);
    return rows;
  }

  async getAllRecords(limit = 50) {
    const sql = `
      SELECT
        id,
        CONCAT(first_name, ' ', COALESCE(middle_name, ''), ' ', last_name, COALESCE(CONCAT(' ', suffix), '')) as full_name,
        address,
        certificate_type as type,
        purpose,
        created_at as date_issued
      FROM resident_details
      ORDER BY created_at DESC
      LIMIT ?
    `;
    const [rows] = await this.pool.execute(sql, [limit]);
    return rows;
  }

  async searchByName(name, limit = 20) {
    const sql = `
      SELECT
        id,
        CONCAT(first_name, ' ', COALESCE(middle_name, ''), ' ', last_name, COALESCE(CONCAT(' ', suffix), '')) as full_name,
        address,
        certificate_type as type,
        purpose,
        created_at as date_issued
      FROM resident_details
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
        COUNT(CASE WHEN pwd = 1 THEN 1 END) as pwd_count,
        COUNT(CASE WHEN registered_voter = 1 THEN 1 END) as voter_count,
        COUNT(CASE WHEN kasambahay = 1 THEN 1 END) as kasambahay_count,
        COUNT(CASE WHEN age >= 60 THEN 1 END) as senior_citizen_count
      FROM resident_details
    `;
    const [rows] = await this.pool.execute(sql);
    return rows[0];
  }

  async getAgeDistribution() {
    const sql = `
      SELECT
        CASE
          WHEN age BETWEEN 0 AND 17 THEN '0-17'
          WHEN age BETWEEN 18 AND 24 THEN '18-24'
          WHEN age BETWEEN 25 AND 34 THEN '25-34'
          WHEN age BETWEEN 35 AND 44 THEN '35-44'
          WHEN age BETWEEN 45 AND 54 THEN '45-54'
          WHEN age BETWEEN 55 AND 64 THEN '55-64'
          ELSE '65+'
        END as age_group,
        COUNT(*) as count
      FROM resident_details
      GROUP BY
        CASE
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
          ELSE 7
        END
    `;
    const [rows] = await this.pool.execute(sql);
    return rows;
  }

  async getReligionDistribution() {
    const sql = `
      SELECT
        religion,
        COUNT(*) as count
      FROM resident_details
      WHERE religion IS NOT NULL AND religion != ''
      GROUP BY religion
      ORDER BY count DESC
    `;
    const [rows] = await this.pool.execute(sql);
    return rows;
  }

  async getGenderDistribution() {
    const sql = `
      SELECT
        gender,
        COUNT(*) as count
      FROM resident_details
      GROUP BY gender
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
      FROM resident_details
      UNION ALL
      SELECT
        'PWD' as category,
        COUNT(CASE WHEN pwd = 1 THEN 1 END) as count
      FROM resident_details
      UNION ALL
      SELECT
        'Senior Citizen' as category,
        COUNT(CASE WHEN age >= 60 THEN 1 END) as count
      FROM resident_details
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
      FROM resident_details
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
        civil_status,
        COUNT(*) as count
      FROM resident_details
      WHERE civil_status IS NOT NULL AND civil_status != ''
      GROUP BY civil_status
      ORDER BY count DESC
    `;
    const [rows] = await this.pool.execute(sql);
    return rows;
  }

  async getByResidentId(residentId) {
    const sql = `
      SELECT
        id,
        certificate_type,
        purpose,
        created_at as date_issued
      FROM resident_details
      WHERE resident_id = ?
      ORDER BY created_at DESC
    `;
    const [rows] = await this.pool.execute(sql, [residentId]);
    return rows;
  }
}

module.exports = new ResidentDetails();
