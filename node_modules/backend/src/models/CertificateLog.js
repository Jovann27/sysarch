const BaseModel = require('./BaseModel');

class CertificateLog extends BaseModel {
  constructor() {
    super('certificate_logs');
  }

  async create(data) {
    const sql = `
      INSERT INTO certificate_logs (
        resident_id,
        resident_name,
        resident_address,
        certificate_type,
        purpose,
        generated_by,
        created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    const [result] = await this.pool.execute(sql, [
      data.resident_id,
      data.resident_name,
      data.resident_address,
      data.certificate_type,
      data.purpose,
      data.generated_by,
      new Date()
    ]);
    return { id: result.insertId };
  }

  async getByResidentId(residentId) {
    const sql = `
      SELECT
        id,
        certificate_type,
        purpose,
        generated_by,
        created_at as date_issued
      FROM certificate_logs
      WHERE resident_id = ?
      ORDER BY created_at DESC
    `;
    const [rows] = await this.pool.execute(sql, [residentId]);
    return rows;
  }

  async getRecentLogs(limit = 100) {
    const sql = `
      SELECT
        id,
        resident_name,
        resident_address,
        certificate_type,
        purpose,
        generated_by,
        created_at as date_issued
      FROM certificate_logs
      ORDER BY created_at DESC
      LIMIT ?
    `;
    const [rows] = await this.pool.execute(sql, [limit]);
    return rows;
  }

  async searchByName(name, limit = 50) {
    const sql = `
      SELECT
        id,
        resident_name,
        resident_address,
        certificate_type,
        purpose,
        generated_by,
        created_at as date_issued
      FROM certificate_logs
      WHERE resident_name LIKE ?
      ORDER BY created_at DESC
      LIMIT ?
    `;
    const [rows] = await this.pool.execute(sql, [`%${name}%`, limit]);
    return rows;
  }

  async checkRecentCertificate(residentName, certificateType, months = 6) {
    const sql = `
      SELECT
        id,
        certificate_type,
        created_at
      FROM certificate_logs
      WHERE resident_name = ?
        AND certificate_type = ?
        AND created_at >= DATE_SUB(NOW(), INTERVAL ? MONTH)
      ORDER BY created_at DESC
      LIMIT 1
    `;
    const [rows] = await this.pool.execute(sql, [residentName, certificateType, months]);
    return rows.length > 0 ? rows[0] : null;
  }

  async getRecentCertificatesByResident(residentName, months = 6) {
    const sql = `
      SELECT
        certificate_type,
        created_at
      FROM certificate_logs
      WHERE resident_name = ?
        AND created_at >= DATE_SUB(NOW(), INTERVAL ? MONTH)
      ORDER BY created_at DESC
    `;
    const [rows] = await this.pool.execute(sql, [residentName, months]);
    return rows;
  }
}

module.exports = new CertificateLog();