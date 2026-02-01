const express = require('express');
const puppeteer = require('puppeteer');
const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');
const ResidentDetails = require('../models/ResidentDetails');
const Kasambahay = require('../models/Kasambahay');
const BarangayInhabitants = require('../models/BarangayInhabitants');
const BusinessPermit = require('../models/BusinessPermit');
const CertificateLog = require('../models/CertificateLog');
const Official = require('../models/Official');
const { validatePersonalDetails, validateKasambahay, validateBarangayInhabitants, validateBusinessPermit } = require('../middleware/validation');
const { authenticateToken, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// Personal Details Form
router.post('/personal-details', optionalAuth, validatePersonalDetails, async (req, res) => {
  try {
    const result = await ResidentDetails.create(req.body);
    res.status(201).json({
      success: true,
      message: 'Personal details submitted successfully',
      data: { id: result.id }
    });
  } catch (error) {
    console.error('Personal details submission error:', error);

    // Check if it's a duplicate error
    if (error.message && error.message.includes('same name, age, and birthdate already exists')) {
      return res.status(409).json({
        success: false,
        message: 'A resident with the same name, age, and birthdate already exists'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Database error occurred'
    });
  }
});

// Kasambahay Registration Form
router.post('/kasambahay-registration', optionalAuth, validateKasambahay, async (req, res) => {
  try {
    const result = await Kasambahay.create(req.body);
    res.status(201).json({
      success: true,
      message: 'Kasambahay registration submitted successfully',
      data: { id: result.id }
    });
  } catch (error) {
    console.error('Kasambahay registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Database error occurred'
    });
  }
});

// Barangay Inhabitants Record Form
router.post('/barangay-inhabitants', optionalAuth, validateBarangayInhabitants, async (req, res) => {
  try {
    const result = await BarangayInhabitants.create(req.body);
    res.status(201).json({
      success: true,
      message: 'Barangay inhabitant record submitted successfully',
      data: { id: result.id }
    });
  } catch (error) {
    console.error('Barangay inhabitants record error:', error);
    res.status(500).json({
      success: false,
      message: 'Database error occurred'
    });
  }
});

// Business Permit Form
router.post('/business-permit', optionalAuth, validateBusinessPermit, async (req, res) => {
  try {
    const { resident_id } = req.body;

    // Check if resident has applied for business permit within last 6 months
    if (resident_id) {
      const recentApplication = await BusinessPermit.checkRecentApplication(resident_id, 6);
      if (recentApplication) {
        const expirationDate = new Date(recentApplication.expiration_date);
        const now = new Date();
        const daysUntilExpiration = Math.ceil((expirationDate - now) / (1000 * 60 * 60 * 24));

        return res.status(400).json({
          success: false,
          message: `A business permit was already issued to this resident on ${new Date(recentApplication.created_at).toLocaleDateString()}. Residents can only apply for one business permit every 6 months. Please wait ${daysUntilExpiration} more days before submitting a new application.`
        });
      }
    }

    const result = await BusinessPermit.create(req.body);
    res.status(201).json({
      success: true,
      message: 'Business permit submitted successfully',
      data: { id: result.id }
    });
  } catch (error) {
    console.error('Business permit submission error:', error);
    res.status(500).json({
      success: false,
      message: 'Database error occurred'
    });
  }
});

// Generate Business Permit PDF
router.post('/business-permit/generate-pdf', optionalAuth, async (req, res) => {
  try {
    const data = req.body;

    // Check for 6-month restriction
    const residentName = data.proprietor_name || '';
    if (residentName) {
      const recentCertificate = await CertificateLog.checkRecentCertificate(residentName, 'Business Permit', 6);
      if (recentCertificate) {
        const lastDate = new Date(recentCertificate.created_at);
        const now = new Date();
        const diffTime = Math.abs(now - lastDate);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        const daysUntilEligible = 180 - diffDays;

        return res.status(400).json({
          success: false,
          message: `A Business Permit was already issued to ${residentName} on ${lastDate.toLocaleDateString()}. Residents can only request one business permit every 6 months. Please wait ${daysUntilEligible} more days before requesting again.`
        });
      }
    }

    // Log the certificate generation to certificate_logs table
    try {
      await CertificateLog.create({
        resident_id: data.resident_id || null,
        resident_name: residentName || 'Unknown',
        resident_address: data.business_address || 'Unknown',
        certificate_type: 'Business Permit',
        purpose: 'Business Permit',
        generated_by: req.user ? req.user.username : 'System'
      });
    } catch (logError) {
      console.warn('Failed to log certificate generation:', logError);
      // Continue with PDF generation even if logging fails
    }

    // Fetch officials data
    let officialsMap = {};
    try {
      const officials = await Official.getAllOfficials();
      officials.forEach(official => {
        officialsMap[official.position_order] = official;
      });
    } catch (error) {
      console.warn('Failed to fetch officials for PDF, using defaults:', error);
      // officialsMap remains empty, will use fallback values
    }

    // Generate HTML content for the certificate
    const htmlContent = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Business Permit Certificate</title>
        <style>
          @page {
            size: letter;
            margin: 0.5in;
          }

          body {
            font-family: 'Times New Roman', Times, serif;
            margin: 0;
            padding: 0;
            background-color: white;
            font-size: 12pt;
            line-height: 1.15;
            color: #000;
          }

          .document {
            max-width: 8.5in;
            margin: 0 auto;
            padding: 0.5in;
            box-sizing: border-box;
          }

          .header {
            text-align: center;
            margin-bottom: 0.4in;
            position: relative;
          }

          .logo-left, .logo-right {
            position: absolute;
            top: 0;
            width: 90px;
            height: auto;
          }

          .logo-left { left: 0; }
          .logo-right { right: 0; }

          .republic {
            font-weight: bold;
            font-size: 13pt;
            letter-spacing: 0.5px;
            margin-bottom: 0.04in;
          }

          .city {
            font-weight: bold;
            font-size: 13pt;
            margin-bottom: 0.12in;
          }

          .office {
            font-size: 10.5pt;
            margin-bottom: 0.08in;
          }

          .barangay-name {
            font-weight: bold;
            font-size: 16pt;
            text-decoration: underline;
            margin-bottom: 0.04in;
            letter-spacing: 0.5px;
          }

          .barangay-details {
            font-size: 10.5pt;
            margin: 0;
            line-height: 1.1;
          }

          .control-number {
            text-align: right;
            font-weight: bold;
            margin-bottom: 0.35in;
            font-size: 10.5pt;
          }

          .clearance-title {
            text-align: center;
            font-weight: bold;
            font-size: 16pt;
            text-decoration: underline;
            margin-bottom: 0.08in;
            letter-spacing: 0.5px;
          }

          .business-subtitle {
            text-align: center;
            font-weight: bold;
            font-size: 13pt;
            font-style: italic;
            margin-bottom: 0.25in;
          }

          .salutation {
            font-style: italic;
            margin-bottom: 0.12in;
          }

          .certification {
            text-align: justify;
            margin-bottom: 0.15in;
            font-size: 11.5pt;
          }

          .business-table td {
            padding: 0.06in 0;
            vertical-align: top;
          }

          .business-table td:first-child {
            width: 1.6in;
            font-weight: bold;
            padding-right: 0.08in;
          }

          .business-table td:last-child {
            border-bottom: 1px solid black;
          }

          .underline-space {
            min-height: 0.18in;
            display: block;
          }

          .date-section {
            margin: 0.25in 0 0.35in 0;
          }

          .date-line {
            margin-bottom: 0.12in;
          }

          .date-line span:first-child {
            font-weight: bold;
            display: inline-block;
            width: 0.9in;
          }

          .underline-long {
            display: inline-block;
            width: 2.2in;
            border-bottom: 1px solid black;
            margin: 0 0.08in;
            vertical-align: bottom;
          }

          .valid-until {
            margin-top: 0.15in;
          }

          .valid-until span:first-child {
            font-weight: bold;
            display: inline-block;
            width: 2in;
          }

          .signature-area {
            text-align: center;
            margin: 0.5in 0 0.35in 0;
          }

          .punong-name {
            font-weight: bold;
            font-size: 13pt;
            letter-spacing: 0.5px;
          }

          .punong-title {
            font-weight: bold;
            margin-top: 0.04in;
            font-size: 11.5pt;
          }

          .payment-table {
            width: 48%;
            float: left;
            border-collapse: collapse;
          }

          .payment-table td {
            padding: 0.06in 0;
            vertical-align: top;
          }

          .payment-table td:first-child {
            width: 0.9in;
            font-weight: bold;
            padding-right: 0.08in;
            font-size: 11.5pt;
          }

          .payment-table td:last-child {
            border-bottom: 1px solid black;
            width: 1.8in;
          }

          .receiver-section {
            width: 48%;
            float: right;
          }

          .receiver-line {
            margin-bottom: 0.06in;
          }

          .receiver-line span:first-child {
            font-weight: bold;
            display: inline-block;
            width: 0.9in;
            font-size: 11.5pt;
          }

          .receiver-underline {
            display: inline-block;
            width: 2.2in;
            border-bottom: 1px solid black;
          }

          .signature-box {
            width: 100%;
            height: 0.6in;
            border: 1px solid black;
            margin: 0.12in 0 0.08in 0;
            position: relative;
          }

          .signature-label {
            position: absolute;
            top: 0.04in;
            left: 0.08in;
            font-size: 9.5pt;
            color: #333;
          }

          .date-field {
            margin-top: 0.08in;
          }

          .date-field span:first-child {
            font-weight: bold;
            display: inline-block;
            width: 0.45in;
            font-size: 11.5pt;
          }

          .underline-short {
            display: inline-block;
            width: 1.3in;
            border-bottom: 1px solid black;
            margin-left: 0.08in;
          }

          .clearfix::after {
            content: "";
            clear: both;
            display: table;
          }
        </style>
      </head>

      <body>
        <div class="document">
          <!-- HEADER SECTION -->
          <div class="header">
            <!-- LOGOS ADDED -->
            <img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==" class="logo-left">
            <img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==" class="logo-right">

            <div class="republic">REPUBLIKA NG PILIPINAS</div>
            <div class="city">Lungsod Quezon</div>
            <div class="office">Tanggapan ng Punong Barangay</div>
            <div class="barangay-name">BARANGAY KALUSUGAN</div>
            <div class="barangay-details">Area 25, District IV</div>
            <div class="barangay-details">4 325-90-25</div>
            <div class="barangay-details">Email: kalusugan.3942@gmail.com</div>
          </div>

          <!-- CONTROL NUMBER -->
          <div class="control-number">
            Control Number: BP-${Date.now()}
          </div>

          <!-- MAIN TITLE -->
          <div class="clearance-title">BARANGAY CLEARANCE</div>
          <div class="business-subtitle">For BUSINESS</div>

          <!-- SALUTATION -->
          <div class="salutation">To Whom It May Concern:</div>

          <!-- CERTIFICATION TEXT -->
          <div class="certification">
            This is to certify that the undersigned approved / disapproved the application
            for a permit to operate / renew the business of:
          </div>

          <!-- BUSINESS TABLE -->
          <table class="business-table" style="width: 100%; margin: 0.15in 0 0.25in 0; border-collapse: collapse;">
            <tr><td>Name of Proprietor</td><td><div class="underline-space">${data.proprietor_name || ''}</div></td></tr>
            <tr><td>Business Name</td><td><div class="underline-space">${data.business_name || ''}</div></td></tr>
            <tr><td>Nature / Type of Business</td><td><div class="underline-space">${data.nature_of_business || ''}</div></td></tr>
            <tr><td>Address of Business</td><td><div class="underline-space">${data.business_address || ''}</div></td></tr>
          </table>

          <div class="certification">
            It is further certified that the subject business establishment is nuisance /
            not nuisance to public order and safety.
          </div>

          <div class="certification">
            This is being issued upon the request of the above-named applicant for
            presentation to the Business Permit and Licensing Office.
          </div>

          <div class="date-section">
            <div class="date-line">
              <span>Date Issued:</span>
              <span class="underline-long">${data.date_received ? new Date(data.date_received).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : ''}</span>
              in Barangay Kalusugan, Quezon City
            </div>

            <div class="valid-until">
              <span>Valid on the date of issue until</span>
              <span class="underline-long">${data.valid_until ? new Date(data.valid_until).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : ''}</span>
            </div>
          </div>

          <div class="signature-area">
            <div class="punong-name">${officialsMap[1]?.name || 'HON. ROCKY DELA CRUZ RABANAL'}</div>
            <div class="punong-title">Punong Barangay</div>
          </div>

          <div class="clearfix">
            <table class="payment-table">
              <tr><td>Amount Paid:</td><td><div class="underline-space">₱${data.amount_paid || ''}</div></td></tr>
              <tr><td>Date Paid:</td><td><div class="underline-space">${data.date_paid ? new Date(data.date_paid).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : ''}</div></td></tr>
              <tr><td>O.R. Number:</td><td><div class="underline-space">${data.or_number || ''}</div></td></tr>
              <tr><td>Received By:</td><td><div class="underline-space">${data.received_by || ''}</div></td></tr>
            </table>

            <div class="receiver-section">
              <div class="receiver-line">
                <span>Received By:</span>
                <span class="receiver-underline">${data.received_by || ''}</span>
              </div>

              <div class="signature-box">
                <div class="signature-label">Signature over Printed Name of Applicant/Representative</div>
              </div>

              <div class="date-field">
                <span>Date:</span>
                <span class="underline-short">${data.date_received ? new Date(data.date_received).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : ''}</span>
              </div>
            </div>
          </div>

        </div>
      </body>
      </html>
    `;

    // Launch Puppeteer and generate PDF
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();
    await page.setContent(htmlContent, { waitUntil: 'networkidle0' });

    const pdfBuffer = await page.pdf({
      format: 'Letter',
      printBackground: true,
      margin: {
        top: '0.5in',
        right: '0.5in',
        bottom: '0.5in',
        left: '0.5in'
      }
    });

    await browser.close();

    // Set headers for PDF download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="business-permit-${Date.now()}.pdf"`);

    res.send(pdfBuffer);

  } catch (error) {
    console.error('PDF generation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate PDF'
    });
  }
});

// Get dashboard records (all residents)
router.get('/records', optionalAuth, async (req, res) => {
  try {
    const { search, limit = 50 } = req.query;

    let personalDetailsRecords = [];
    let kasambahayRecords = [];
    let inhabitantsRecords = [];
    let businessPermitRecords = [];

    if (search) {
      // Search functionality
      personalDetailsRecords = await ResidentDetails.searchByName(search, Math.ceil(limit / 4));
      kasambahayRecords = await Kasambahay.searchByEmployer(search, Math.ceil(limit / 4));
      inhabitantsRecords = await BarangayInhabitants.searchByName(search, Math.ceil(limit / 4));
      businessPermitRecords = await BusinessPermit.searchByName(search, Math.ceil(limit / 4));
    } else {
      // Get all records instead of just recent ones
      personalDetailsRecords = await ResidentDetails.getAllRecords(Math.ceil(limit / 4));
      kasambahayRecords = await Kasambahay.getAllRecords(Math.ceil(limit / 4));
      inhabitantsRecords = await BarangayInhabitants.getAllRecords(Math.ceil(limit / 4));
      businessPermitRecords = await BusinessPermit.getAllRecords(Math.ceil(limit / 4));
    }

    // Format and combine results
    const formattedRecords = [
      ...personalDetailsRecords.map(record => ({
        id: `personal-${record.id}`,
        name: record.full_name || record.name,
        address: record.address,
        type: record.type || 'Personal Details',
        category: record.certificate_type || record.category,
        date_issued: record.date_issued
      })),
      ...kasambahayRecords.map(record => ({
        id: `kasambahay-${record.id}`,
        name: record.name,
        address: record.address,
        type: record.type,
        category: record.category,
        date_issued: record.date_issued
      })),
      ...inhabitantsRecords.map(record => ({
        id: `rbi-${record.id}`,
        name: record.name,
        address: record.address,
        type: record.type,
        category: record.category,
        date_issued: record.date_issued
      })),
      ...businessPermitRecords.map(record => ({
        id: `business-${record.id}`,
        name: record.proprietor_name,
        address: record.business_address,
        type: 'Business Permit',
        category: 'Business Permit',
        date_issued: record.date_issued
      }))
    ];

    // Sort by date and limit
    const sortedRecords = formattedRecords
      .sort((a, b) => new Date(b.date_issued) - new Date(a.date_issued))
      .slice(0, parseInt(limit));

    res.json({
      success: true,
      data: sortedRecords
    });
  } catch (error) {
    console.error('Records fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Database error occurred'
    });
  }
});

// Get dashboard statistics - ONLY from residents table
router.get('/stats', optionalAuth, async (req, res) => {
  try {
    // Get stats from resident_details table (main residents table)
    const residentStats = await ResidentDetails.getStats();
    
    // Get business permits stats for certificate count
    const businessPermitStats = await BusinessPermit.getStats();
    
    // Calculate voter and non-voter statistics
    const totalPopulation = residentStats.total || 0;
    const voterCount = residentStats.voter_count || 0;
    const nonVoterCount = totalPopulation - voterCount;
    
    // Use resident-based kasambahay count for employment data
    const employedCount = residentStats.kasambahay_count || 0;
    const unemployedCount = totalPopulation - employedCount;
    
    // Calculate employment rate percentages
    const employmentPercentage = totalPopulation > 0 ? Math.round((employedCount / totalPopulation) * 100) : 0;
    const unemploymentPercentage = 100 - employmentPercentage;

    // Calculate total certificates from certificate_logs table
    const [certificateLogs] = await CertificateLog.pool.execute(`
      SELECT COUNT(*) as total_certificates 
      FROM certificate_logs 
      WHERE certificate_type IN ('Certificate of Indigency', 'Certificate of Employment', 'Certificate of Residency')
    `);
    
    // Total issued documents = certificates + business permits
    const totalCertificates = (certificateLogs[0]?.total_certificates || 0) + (businessPermitStats.total || 0);
    
    // Personal certificates count (only certificates that have been requested/generated)
    const personalCertificates = certificateLogs[0]?.total_certificates || 0;

    // Kasambahay registrations count
    const kasambahayStats = await Kasambahay.getStats();
    const kasambahayRegistrations = kasambahayStats.total || 0;

    res.json({
      success: true,
      data: {
        resident_details: residentStats,
        business_permits: businessPermitStats,
        // Active certificates breakdown
        active_certificates: {
          business: businessPermitStats.total || 0,
          personal: personalCertificates || 0,
          kasambahay: kasambahayRegistrations || 0,
          total: totalCertificates || 0
        },
        // Population statistics
        population: {
          total_population: totalPopulation,
          voters: voterCount,
          non_voters: nonVoterCount,
          voter_percentage: totalPopulation > 0 ? Math.round((voterCount / totalPopulation) * 100) : 0,
          non_voter_percentage: totalPopulation > 0 ? Math.round((nonVoterCount / totalPopulation) * 100) : 0
        },
        // Employment statistics
        employment_rate: {
          total_population: totalPopulation,
          employed: employedCount,
          unemployed: unemployedCount,
          employment_percentage: totalPopulation > 0 ? Math.round((employedCount / totalPopulation) * 100) : 0,
          unemployment_percentage: totalPopulation > 0 ? Math.round((unemployedCount / totalPopulation) * 100) : 0
        },
        total_records: totalCertificates // Total certificates from certificate_logs table
      }
    });
  } catch (error) {
    console.error('Stats fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Database error occurred'
    });
  }
});

// Get monthly document statistics
router.get('/monthly-stats', optionalAuth, async (req, res) => {
  try {
    const { year = new Date().getFullYear() } = req.query;

    // Get monthly counts for each document type
    const [personalMonthly] = await ResidentDetails.pool.execute(`
      SELECT
        MONTH(created_at) as month,
        COUNT(*) as count
      FROM resident_details
      WHERE YEAR(created_at) = ?
      GROUP BY MONTH(created_at)
      ORDER BY MONTH(created_at)
    `, [year]);

    const [kasambahayMonthly] = await Kasambahay.pool.execute(`
      SELECT
        MONTH(created_at) as month,
        COUNT(*) as count
      FROM kasambahay_registration
      WHERE YEAR(created_at) = ?
      GROUP BY MONTH(created_at)
      ORDER BY MONTH(created_at)
    `, [year]);

    const [inhabitantsMonthly] = await BarangayInhabitants.pool.execute(`
      SELECT
        MONTH(created_at) as month,
        COUNT(*) as count
      FROM barangay_inhabitants
      WHERE YEAR(created_at) = ?
      GROUP BY MONTH(created_at)
      ORDER BY MONTH(created_at)
    `, [year]);

    const [businessMonthly] = await BusinessPermit.pool.execute(`
      SELECT
        MONTH(created_at) as month,
        COUNT(*) as count
      FROM business_permits
      WHERE YEAR(created_at) = ?
      GROUP BY MONTH(created_at)
      ORDER BY MONTH(created_at)
    `, [year]);

    // Create monthly data array for 12 months
    const monthlyData = [];
    const monthNames = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

    for (let i = 1; i <= 12; i++) {
      const personalCount = personalMonthly.find(item => item.month === i)?.count || 0;
      const kasambahayCount = kasambahayMonthly.find(item => item.month === i)?.count || 0;
      const inhabitantsCount = inhabitantsMonthly.find(item => item.month === i)?.count || 0;
      const businessCount = businessMonthly.find(item => item.month === i)?.count || 0;

      monthlyData.push({
        month: monthNames[i - 1],
        personal_details: personalCount,
        kasambahay: kasambahayCount,
        barangay_inhabitants: inhabitantsCount,
        business_permits: businessCount,
        total: personalCount + kasambahayCount + inhabitantsCount + businessCount
      });
    }

    res.json({
      success: true,
      data: monthlyData,
      year: year
    });
  } catch (error) {
    console.error('Monthly stats fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Database error occurred'
    });
  }
});

// Get resident distribution statistics
router.get('/distribution-stats', optionalAuth, async (req, res) => {
  try {
    const stats = await ResidentDetails.getStats();
    const totalPopulation = stats ? Number(stats.total) || 0 : 0;

    const [ageDistribution, religionDistribution, genderDistribution, sectoralDistribution, residentialDistribution, civilStatusDistribution] = await Promise.all([
      ResidentDetails.getAgeDistribution(),
      ResidentDetails.getReligionDistribution(),
      ResidentDetails.getGenderDistribution(),
      ResidentDetails.getSectoralDistribution(),
      ResidentDetails.getResidentialDistribution(),
      ResidentDetails.getCivilStatusDistribution()
    ]);

    const sumCounts = (arr) => (arr || []).reduce((s, item) => s + (item && item.count ? Number(item.count) : 0), 0);

    const ageSum = sumCounts(ageDistribution);
    const religionSum = sumCounts(religionDistribution);
    const genderSum = sumCounts(genderDistribution);
    const civilStatusSum = sumCounts(civilStatusDistribution);

    const mismatches = {
      age: totalPopulation - ageSum,
      religion: totalPopulation - religionSum,
      gender: totalPopulation - genderSum,
      civil_status: totalPopulation - civilStatusSum
    };

    const valid = Object.values(mismatches).every(diff => diff === 0);

    res.json({
      success: true,
      data: {
        age_distribution: ageDistribution,
        religion_distribution: religionDistribution,
        gender_distribution: genderDistribution,
        sectoral_distribution: sectoralDistribution,
        residential_distribution: residentialDistribution,
        civil_status_distribution: civilStatusDistribution
      },
      meta: {
        total_population: totalPopulation,
        valid_distributions: valid,
        mismatches
      }
    });
  } catch (error) {
    console.error('Distribution stats fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Database error occurred'
    });
  }
});

// Get certificate logs (authenticated users only)
router.get('/certificate-logs', authenticateToken, async (req, res) => {
  try {
    const { search, limit = 100 } = req.query;

    // Get certificate logs from the certificate_logs table
    let certificateLogs = [];
    let sql = `
      SELECT 
        id,
        resident_name as name,
        resident_address as address,
        certificate_type as type,
        certificate_type as category,
        created_at as date_issued
      FROM certificate_logs
    `;
    let params = [];

    if (search) {
      sql += ' WHERE resident_name LIKE ? OR certificate_type LIKE ?';
      const searchPattern = `%${search}%`;
      params = [searchPattern, searchPattern];
    }

    sql += ' ORDER BY created_at DESC LIMIT ?';
    params.push(limit);

    const [rows] = await CertificateLog.pool.execute(sql, params);
    certificateLogs = rows;

    res.json({
      success: true,
      data: certificateLogs
    });
  } catch (error) {
    console.error('Certificate logs fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Database error occurred'
    });
  }
});

// Get individual record details (authenticated users only)
router.get('/records/:type/:id', authenticateToken, async (req, res) => {
  try {
    const { type, id } = req.params;
    let record = null;

    switch (type) {
      case 'personal':
        record = await ResidentDetails.findById(id);
        break;
      case 'kasambahay':
        record = await Kasambahay.findById(id);
        break;
      case 'rbi':
        record = await BarangayInhabitants.findById(id);
        break;
      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid record type'
        });
    }

    if (!record) {
      return res.status(404).json({
        success: false,
        message: 'Record not found'
      });
    }

    res.json({
      success: true,
      data: record
    });
  } catch (error) {
    console.error('Record detail fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Database error occurred'
    });
  }
});

// Get resident details with certificate history
router.get('/residents/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const result = await BarangayInhabitants.getWithCertificateHistory(id);

    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'Resident not found'
      });
    }

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Resident detail fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Database error occurred'
    });
  }
});

// Search residents
router.get('/residents', authenticateToken, async (req, res) => {
  try {
    const { search, limit = 20 } = req.query;

    let residents = [];

    if (search) {
      residents = await BarangayInhabitants.searchByName(search, limit);
    } else {
      residents = await BarangayInhabitants.getRecentRecords(limit);
    }

    res.json({
      success: true,
      data: residents
    });
  } catch (error) {
    console.error('Residents search error:', error);
    res.status(500).json({
      success: false,
      message: 'Database error occurred'
    });
  }
});

// Get resident details for drag and drop
router.get('/resident-details', authenticateToken, async (req, res) => {
  try {
    const { search, limit = 50 } = req.query;

    let residents = [];

    if (search) {
      residents = await ResidentDetails.searchByName(search, limit);
    } else {
      // Get all resident details, not just recent ones for drag and drop
      const sql = `
        SELECT
          id,
          first_name,
          middle_name,
          last_name,
          suffix,
          CONCAT(first_name, ' ', COALESCE(middle_name, ''), ' ', last_name, COALESCE(CONCAT(' ', suffix), '')) as full_name,
          address,
          gender,
          civil_status,
          date_of_birth,
          place_of_birth,
          citizenship,
          occupation,
          registered_voter
        FROM resident_details
        ORDER BY created_at DESC
        LIMIT ?
      `;
      const [rows] = await ResidentDetails.pool.execute(sql, [limit]);
      residents = rows;
    }

    res.json({
      success: true,
      data: residents
    });
  } catch (error) {
    console.error('Resident details fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Database error occurred'
    });
  }
});

// Officials Management Routes
router.get('/officials', optionalAuth, async (req, res) => {
  try {
    const officials = await Official.getAllOfficials();
    res.json({
      success: true,
      data: officials
    });
  } catch (error) {
    console.error('Officials fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Database error occurred'
    });
  }
});

router.put('/officials/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, title, committee } = req.body;

    const result = await Official.updateOfficial(id, {
      name,
      title,
      committee
    });

    if (result) {
      res.json({
        success: true,
        message: 'Official updated successfully'
      });
    } else {
      res.status(404).json({
        success: false,
        message: 'Official not found'
      });
    }
  } catch (error) {
    console.error('Official update error:', error);
    res.status(500).json({
      success: false,
      message: 'Database error occurred'
    });
  }
});

router.post('/officials', authenticateToken, async (req, res) => {
  try {
    const { position, name, title, committee, position_order } = req.body;

    const result = await Official.createOfficial({
      position,
      name,
      title,
      committee,
      position_order
    });

    res.status(201).json({
      success: true,
      message: 'Official created successfully',
      data: result
    });
  } catch (error) {
    console.error('Official creation error:', error);
    res.status(500).json({
      success: false,
      message: 'Database error occurred'
    });
  }
});

// Generate Certificate of Employment PDF using PDFKit
router.post('/certificate-of-employment/generate-pdf', optionalAuth, async (req, res) => {
  try {
    const path = require('path');
    const fs = require('fs');
    const data = req.body;

    // Check for 6-month restriction
    const residentName = data.first_name ? `${data.first_name} ${data.middle_name || ''} ${data.last_name || ''} ${data.suffix || ''}`.trim() : '';
    if (residentName) {
      const recentCertificate = await CertificateLog.checkRecentCertificate(residentName, 'Certificate of Employment', 6);
      if (recentCertificate) {
        const lastDate = new Date(recentCertificate.created_at);
        const now = new Date();
        const diffTime = Math.abs(now - lastDate);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        const daysUntilEligible = 180 - diffDays;

        return res.status(400).json({
          success: false,
          message: `A Certificate of Employment was already issued to ${residentName} on ${lastDate.toLocaleDateString()}. Residents can only request one certificate of this type every 6 months. Please wait ${daysUntilEligible} more days before requesting again.`
        });
      }
    }

    // Log the certificate generation to certificate_logs table
    try {
      await CertificateLog.create({
        resident_id: data.resident_id || null,
        resident_name: residentName || 'Unknown',
        resident_address: data.address || 'Unknown',
        certificate_type: 'Certificate of Employment',
        purpose: data.purpose || 'Certificate of Employment',
        generated_by: req.user ? req.user.username : 'System'
      });
    } catch (logError) {
      console.warn('Failed to log certificate generation:', logError);
      // Continue with PDF generation even if logging fails
    }

    // Save resident data to resident_details table if it doesn't already exist (without validation)
    if (data.first_name && data.last_name && data.date_of_birth) {
      try {
        // Check if resident already exists
        const existingResident = await ResidentDetails.checkDuplicate(
          data.first_name,
          data.last_name,
          data.age || '',
          data.date_of_birth
        );

        if (!existingResident) {
          // Transform data to match resident_details schema
          const residentData = {
            first_name: data.first_name,
            middle_name: data.middle_name || '',
            last_name: data.last_name,
            suffix: data.suffix || '',
            full_name: data.first_name ? `${data.first_name} ${data.middle_name || ''} ${data.last_name || ''} ${data.suffix || ''}`.trim() : '',
            address: data.address || '',
            age: data.age || '',
            civil_status: data.civil_status ? data.civil_status.charAt(0).toUpperCase() + data.civil_status.slice(1) : '',
            date_of_birth: data.date_of_birth,
            gender: data.gender ? data.gender.charAt(0).toUpperCase() + data.gender.slice(1) : '',
            occupation: data.occupation || '',
            citizenship: data.citizenship || 'Filipino',
            religion: data.religion || 'Catholic',
            contact_no: data.contact_no || '',
            place_of_birth: data.place_of_birth || '',
            province: data.province || 'Quezon City',
            pwd: data.pwd === true || data.pwd === 'yes' || data.pwd === 'true',
            tenant: data.tenant === true || data.tenant === 'yes' || data.tenant === 'true',
            living_with_relative: data.living_with_relative === true || data.living_with_relative === 'yes' || data.living_with_relative === 'true',
            registered_voter: data.registered_voter === true || data.registered_voter === 'yes' || data.registered_voter === 'true',
            house_owner: data.house_owner === true || data.house_owner === 'yes' || data.house_owner === 'true',
            kasambahay: data.kasambahay === true || data.kasambahay === 'yes' || data.kasambahay === 'true',
            educational_attainment: data.educational_attainment || '',
            employment_status: data.employment_status || '',
            years_residing: data.years_residing || '',
            certificate_type: 'Certificate of Employment',
            purpose: data.purpose || 'Certificate of Employment'
          };

          await ResidentDetails.create(residentData);
        }
      } catch (residentError) {
        console.warn('Failed to save resident data:', residentError);
        // Continue with PDF generation even if resident saving fails
      }
    }

    // Fetch officials data
    let officialsMap = {};
    try {
      const officials = await Official.getAllOfficials();
      officials.forEach(official => {
        officialsMap[official.position_order] = official;
      });
    } catch (error) {
      console.warn('Failed to fetch officials for PDF, using defaults:', error);
    }

    // Helper function to format date
    const formatDate = (dateString) => {
      if (!dateString) return '';
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    };

    // Helper function to get current date
    const getCurrentDate = () => {
      return new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    };

    // Create PDF document - Letter size is 8.5 x 11 inches
    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: 40, bottom: 40, left: 40, right: 40 }
    });

    // Set response headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="certification-${Date.now()}.pdf"`);

    // Pipe PDF to response
    doc.pipe(res);

    // Constants
    const PAGE_WIDTH = 8.5 * 72; // 612 points
    const PAGE_HEIGHT = 11 * 72; // 792 points
    const MARGIN = 40;
    const CONTENT_WIDTH = PAGE_WIDTH - (MARGIN * 2);

    let yPos = MARGIN;

    // ===== HEADER SECTION =====
    const headerY = yPos;

    // LEFT LOGO - Kalusugan seal
    const leftLogoSize = 70;
    const leftLogoX = MARGIN + 10;
    const leftLogoY = headerY;
    
    try {
      const kalusuganhLogoPath = path.join(__dirname, 'images/kalusugan.png');
      if (fs.existsSync(kalusuganhLogoPath)) {
        doc.image(kalusuganhLogoPath, leftLogoX, leftLogoY, { 
          width: leftLogoSize, 
          height: leftLogoSize
        });
      }
    } catch (error) {
      console.warn('Failed to load kalusugan logo:', error);
    }

    // CENTER TEXT
    const centerTextX = 160;
    const centerTextY = headerY + 5;

    doc.fontSize(8)
       .fillColor('#666666')
       .font('Times-Roman')
       .text('Republika ng Pilipinas', centerTextX, centerTextY, { width: 240, align: 'center' });

    doc.fontSize(9)
       .fillColor('#DC2626')
       .font('Times-Bold')
       .text('Tanggapan ng Sangguniang Barangay', centerTextX, centerTextY + 12, { width: 240, align: 'center' });

    doc.fontSize(11)
       .fillColor('#2563EB')
       .font('Times-Bold')
       .text('BARANGAY KALUSUGAN', centerTextX, centerTextY + 26, { width: 240, align: 'center' });

    doc.fontSize(7)
       .fillColor('#666666')
       .font('Times-Roman')
       .text('Area 21, District IV, Quezon City', centerTextX, centerTextY + 42, { width: 240, align: 'center' });

    doc.fontSize(7)
       .text('☎ 252-96-21', centerTextX, centerTextY + 53, { width: 240, align: 'center' });

    doc.fontSize(7)
       .fillColor('#2563EB')
       .text('Email: kalusugan2014@gmail.com', centerTextX, centerTextY + 64, { width: 240, align: 'center' });

    // MIDDLE LOGO - BGP (Bagong Pilipinas)
    const middleLogoWidth = 60;
    const middleLogoHeight = 55;
    const middleLogoX = 420;
    const middleLogoY = headerY + 8;
    
    try {
      const bgpLogoPath = path.join(__dirname, 'images/bgp.png');
      if (fs.existsSync(bgpLogoPath)) {
        doc.image(bgpLogoPath, middleLogoX, middleLogoY, { 
          width: middleLogoWidth, 
          height: middleLogoHeight
        });
      }
    } catch (error) {
      console.warn('Failed to load BGP logo:', error);
    }

    // RIGHT LOGO - QC
    const rightLogoWidth = 60;
    const rightLogoHeight = 65;
    const rightLogoX = 500;
    const rightLogoY = headerY + 5;
    
    try {
      const qcLogoPath = path.join(__dirname, 'images/qc.png');
      if (fs.existsSync(qcLogoPath)) {
        doc.image(qcLogoPath, rightLogoX, rightLogoY, { 
          width: rightLogoWidth, 
          height: rightLogoHeight
        });
      }
    } catch (error) {
      console.warn('Failed to load QC logo:', error);
    }

    yPos = headerY + 80;

    // Horizontal line after header
    doc.strokeColor('#000000')
       .lineWidth(1.5)
       .moveTo(MARGIN, yPos)
       .lineTo(PAGE_WIDTH - MARGIN, yPos)
       .stroke();

    yPos += 15;

    // ===== CERTIFICATION TITLE =====
    doc.fontSize(14)
       .fillColor('#000000')
       .font('Times-Bold')
       .text('C E R T I F I C A T I O N', MARGIN, yPos, { 
         width: CONTENT_WIDTH, 
         align: 'center',
         underline: true 
       });

    yPos += 30;

    // ===== BODY CONTENT =====
    doc.fontSize(10)
       .fillColor('#000000')
       .font('Times-Bold')
       .text('To Whom It May Concern:', MARGIN, yPos);

    yPos += 18;

    // Main body paragraph
    const bodyText = 'This is to certify that below name is a bonafide resident of this Barangay and who is personally known to me to be a law – abiding citizen and of good moral character. That of my own personal knowledge, ';
    
    doc.fontSize(10)
       .font('Times-Roman')
       .text(bodyText, MARGIN, yPos, { 
         width: CONTENT_WIDTH, 
         align: 'justify',
         continued: true 
       })
       .font('Times-Bold')
       .text('he / she', { continued: true })
       .font('Times-Roman')
       .text(' has not committed, nor been involved in any kind of unlawful activities in this Barangay.', { 
         align: 'justify',
         width: CONTENT_WIDTH
       });

    yPos += 45;

    // ===== INFORMATION FIELDS =====
    const fullName = data.first_name ? `${data.first_name} ${data.middle_name || ''} ${data.last_name || ''} ${data.suffix || ''}`.trim() : '';
    const birthdayAge = data.date_of_birth ? `${formatDate(data.date_of_birth)} / ${data.age || ''}` : '';
    const civilStatus = data.civil_status ? data.civil_status.charAt(0).toUpperCase() + data.civil_status.slice(1) : '';
    const address = data.address || '';

    const fields = [
      { label: 'Name:', value: fullName },
      { label: 'Birthday/Age:', value: birthdayAge },
      { label: 'Civil Status:', value: civilStatus },
      { label: 'Address:', value: address }
    ];

    fields.forEach(field => {
      doc.fontSize(10)
         .font('Times-Bold')
         .fillColor('#000000')
         .text(field.label, MARGIN, yPos, { width: 90 });
      
      // Draw underline
      doc.moveTo(MARGIN + 95, yPos + 12)
         .lineTo(PAGE_WIDTH - MARGIN, yPos + 12)
         .stroke();

      if (field.value) {
        doc.font('Times-Roman')
           .text(field.value, MARGIN + 100, yPos);
      }

      yPos += 18;
    });

    yPos += 5;

    // Request statement
    doc.fontSize(9)
       .font('Times-Roman')
       .text('This certification is being issued upon the request of the above – named applicant for:', MARGIN, yPos, { width: CONTENT_WIDTH });

    yPos += 16;

    // ===== CHECKBOXES =====
    // Checkbox 1: EMPLOYMENT
    const isEmploymentChecked = data.selectedCheckboxes && data.selectedCheckboxes.employment;
    doc.rect(MARGIN, yPos, 10, 10).stroke();
    if (isEmploymentChecked) {
      doc.fontSize(9).text('✓', MARGIN + 2, yPos);
    }
    doc.fontSize(9)
       .font('Times-Bold')
       .fillColor('#000000')
       .text('EMPLOYMENT ', MARGIN + 16, yPos, { continued: true })
       .font('Times-Roman')
       .text('( Local / Abroad )');
    
    yPos += 14;

    // Checkbox 2: PWD/SENIOR/SOLO PARENT
    const isPwdChecked = data.selectedCheckboxes && data.selectedCheckboxes.pwd;
    doc.rect(MARGIN, yPos, 10, 10).stroke();
    if (isPwdChecked) {
      doc.fontSize(9).text('✓', MARGIN + 2, yPos);
    }
    doc.fontSize(9)
       .font('Times-Roman')
       .text('Application for ( ', MARGIN + 16, yPos, { continued: true })
       .font('Times-Bold')
       .text('NEW / RENEWAL', { continued: true })
       .font('Times-Roman')
       .text(' ) of ', { continued: true })
       .font('Times-Bold')
       .text('PWD ID / SENIOR CITIZEN ID / SOLO PARENT ID');
    
    yPos += 14;

    // Checkbox 3: PHILHEALTH
    const isPhilhealthChecked = data.selectedCheckboxes && data.selectedCheckboxes.philhealth;
    doc.rect(MARGIN, yPos, 10, 10).stroke();
    if (isPhilhealthChecked) {
      doc.fontSize(9).text('✓', MARGIN + 2, yPos);
    }
    doc.fontSize(9)
       .font('Times-Bold')
       .text('PHILHEALTH / OPEN BANK ACCOUNT / POSTAL ID / T.I.N.', MARGIN + 16, yPos);
    
    yPos += 14;

    // Checkbox 4: OTHERS
    const isOthersChecked = data.selectedCheckboxes && data.selectedCheckboxes.others;
    doc.rect(MARGIN, yPos, 10, 10).stroke();
    if (isOthersChecked) {
      doc.fontSize(9).text('✓', MARGIN + 2, yPos);
    }
    doc.fontSize(9)
       .font('Times-Bold')
       .text('OTHERS:', MARGIN + 16, yPos);
    
    // Draw underline for others
    doc.moveTo(MARGIN + 60, yPos + 11)
       .lineTo(PAGE_WIDTH - MARGIN, yPos + 11)
       .stroke();
    
    yPos += 14;

    yPos += 8;

    // Horizontal line
    doc.moveTo(MARGIN, yPos)
       .lineTo(PAGE_WIDTH - MARGIN, yPos)
       .stroke();

    yPos += 12;

    // ===== DATE ISSUED SECTION =====
    doc.fontSize(9)
       .font('Times-Bold')
       .text('Date Issued:', MARGIN, yPos, { width: 70 });
    
    doc.moveTo(MARGIN + 75, yPos + 11)
       .lineTo(MARGIN + 250, yPos + 11)
       .stroke();

    doc.font('Times-Roman')
       .text(getCurrentDate(), MARGIN + 80, yPos);

    doc.font('Times-Roman')
       .fontSize(8)
       .text('in Barangay Kalusugan, Quezon City', MARGIN + 260, yPos);

    yPos += 18;

    doc.fontSize(9)
       .font('Times-Bold')
       .text('Place Issued:', MARGIN, yPos, { width: 70 });
    
    doc.moveTo(MARGIN + 75, yPos + 11)
       .lineTo(PAGE_WIDTH - MARGIN, yPos + 11)
       .stroke();

    doc.font('Times-Bold')
       .text('Barangay Kalusugan, Quezon City', MARGIN + 80, yPos);

    yPos += 25;

    // ===== SIGNATURE SECTION (Two Columns) =====
    const leftColX = MARGIN;
    const rightColX = PAGE_WIDTH / 2 + 10;
    const colWidth = (CONTENT_WIDTH / 2) - 20;

    // LEFT COLUMN
    let leftY = yPos;

    doc.fontSize(9)
       .font('Times-Bold')
       .text('Signed FOR and BY the approval of P/B ROCKY', leftColX, leftY, { width: colWidth });

    leftY += 12;

    doc.text('DELA CRUZ RABANAL', leftColX, leftY, { width: colWidth });

    leftY += 10;

    doc.fontSize(7)
       .font('Times-Roman')
       .text('(In case the Punong Barangay is unavailable)', leftColX, leftY, { width: colWidth });

    leftY += 20;

    // Kagawad signature line
    doc.fontSize(9)
       .font('Times-Bold')
       .text('HON.', leftColX, leftY);

    doc.moveTo(leftColX, leftY + 18)
       .lineTo(leftColX + colWidth - 20, leftY + 18)
       .stroke();

    leftY += 22;

    doc.fontSize(8)
       .font('Times-Roman')
       .text('Kagawad, Officer-On-Duty', leftColX, leftY);

    leftY += 18;

    // Thumb mark
    doc.fontSize(7)
       .font('Times-Roman')
       .text('(Applicant Right Thumb Mark)', leftColX, leftY);

    leftY += 10;

    doc.rect(leftColX, leftY, 70, 85)
       .stroke();

    leftY += 90;

    // Received by
    doc.fontSize(8)
       .font('Times-Bold')
       .text('Received by:', leftColX, leftY);

    doc.moveTo(leftColX + 65, leftY + 11)
       .lineTo(leftColX + colWidth - 20, leftY + 11)
       .stroke();

    leftY += 16;

    doc.fontSize(8)
       .font('Times-Bold')
       .text('Date:', leftColX, leftY);

    doc.moveTo(leftColX + 30, leftY + 11)
       .lineTo(leftColX + colWidth - 20, leftY + 11)
       .stroke();

    // RIGHT COLUMN - Punong Barangay Signature
    let rightY = yPos + 70;

    // Signature line
    doc.moveTo(rightColX + 40, rightY)
       .lineTo(rightColX + colWidth - 40, rightY)
       .lineWidth(2)
       .stroke();

    rightY += 8;

    // Official name
    doc.fontSize(10)
       .font('Times-Bold')
       .fillColor('#000000')
       .text(officialsMap[1]?.name || 'HON. ROCKY DC. RABANAL', rightColX, rightY, { width: colWidth, align: 'center' });

    rightY += 14;

    // Position
    doc.fontSize(9)
       .font('Times-Roman')
       .text('Punong Barangay', rightColX, rightY, { width: colWidth, align: 'center' });

    rightY += 20;

    // Logo watermark in signature area
    try {
      const sealPath = path.join(__dirname, '../public/images/kalusugan.png');
      if (fs.existsSync(sealPath)) {
        doc.save();
        doc.opacity(0.3);
        const sealSize = 90;
        const sealX = rightColX + (colWidth - sealSize) / 2;
        doc.image(sealPath, sealX, rightY, { 
          width: sealSize, 
          height: sealSize 
        });
        doc.restore();
      }
    } catch (error) {
      console.warn('Failed to load signature seal:', error);
    }

    // ===== OFFICIALS DIRECTORY (Bottom) =====
    yPos = PAGE_HEIGHT - 120;

    // Top border line
    doc.strokeColor('#000000')
       .lineWidth(1.5)
       .moveTo(MARGIN, yPos)
       .lineTo(PAGE_WIDTH - MARGIN, yPos)
       .stroke();

    yPos += 8;

    // Officials grid (4 columns, 3 rows)
    const officials = [
      { name: 'HON. ROCKY DC. RABANAL', position: 'Punong Barangay' },
      { name: 'Kgd. Roderick M. Hara', position: 'Committee On Livelihood Cooperative, Industry, And Senior Citizens Affairs' },
      { name: 'Kgd. Christopher C. Serrano', position: 'Committee On Drug Abuse, Peace And Order, Public Welfare And Safety' },
      { name: 'Kgd. Margaret Lyra Maruzzo', position: 'Committee on Health, Education, Gender and Development, And Family Affairs' },
      { name: 'Kgd. Ferdison D. Barbon', position: 'Committee On Ethics and Good Government, Human Rights Advocacy And Justice' },
      { name: 'Kgd. Elissa R. Payumo', position: 'Committee On Infrastructure, Urban Poor, Public Service, Transportation, And Communication' },
      { name: 'Kgd. Robin C. Porlaje', position: 'Committee On Appropriations, Budget Finance, Ways And Means' },
      { name: 'Kgd. Reynaldo SJ. Seva', position: 'Committee On Sanitation And Beautification, Waste Management, And Environmental' },
      { name: 'Corazon L. Prado', position: 'Secretary' },
      { name: 'Fritzie F. Ulpindo', position: 'Treasurer' },
      { name: 'Elmer Z. Pinca', position: 'BPSO Ex-O' },
      { name: 'John Vincent D. Aliado', position: 'SK Chairman' }
    ];

    const numCols = 4;
    const officialColWidth = CONTENT_WIDTH / numCols;
    let officialIndex = 0;

    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < numCols; col++) {
        if (officialIndex < officials.length) {
          const official = officials[officialIndex];
          const xOffset = MARGIN + (col * officialColWidth);
          const yOffset = yPos + (row * 32);

          doc.fontSize(7)
             .fillColor('#2563EB')
             .font('Times-Bold')
             .text(official.name, xOffset, yOffset, { width: officialColWidth - 8 });

          doc.fontSize(6)
             .fillColor('#000000')
             .font('Times-Roman')
             .text(official.position, xOffset, yOffset + 9, { width: officialColWidth - 8 });

          officialIndex++;
        }
      }
    }

    // End PDF
    doc.end();

  } catch (error) {
    console.error('Certification PDF generation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate PDF'
    });
  }
});

// Generate Certificate of Indigency PDF using PDFKit
router.post('/certificate-of-indigency/generate-pdf', optionalAuth, async (req, res) => {
  try {
    const path = require('path');
    const fs = require('fs');
    const data = req.body;

    // Check for 6-month restriction
    const residentName = data.first_name ? `${data.first_name} ${data.middle_name || ''} ${data.last_name || ''} ${data.suffix || ''}`.trim() : '';
    if (residentName) {
      const recentCertificate = await CertificateLog.checkRecentCertificate(residentName, 'Certificate of Indigency', 6);
      if (recentCertificate) {
        const lastDate = new Date(recentCertificate.created_at);
        const now = new Date();
        const diffTime = Math.abs(now - lastDate);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        const daysUntilEligible = 180 - diffDays;

        return res.status(400).json({
          success: false,
          message: `A Certificate of Indigency was already issued to ${residentName} on ${lastDate.toLocaleDateString()}. Residents can only request one certificate of this type every 6 months. Please wait ${daysUntilEligible} more days before requesting again.`
        });
      }
    }

    // Log the certificate generation
    try {
      await CertificateLog.create({
        resident_id: data.resident_id || null,
        resident_name: residentName || 'Unknown',
        resident_address: data.address || 'Unknown',
        certificate_type: 'Certificate of Indigency',
        purpose: data.purpose || 'Unknown',
        generated_by: req.user ? req.user.username : 'System'
      });
    } catch (logError) {
      console.warn('Failed to log certificate generation:', logError);
      // Continue with PDF generation even if logging fails
    }

    // Fetch officials data
    let officialsMap = {};
    try {
      const officials = await Official.getAllOfficials();
      officials.forEach(official => {
        officialsMap[official.position_order] = official;
      });
    } catch (error) {
      console.warn('Failed to fetch officials for PDF, using defaults:', error);
    }

    // Helper function to format date
    const formatDate = (dateString) => {
      if (!dateString) return '';
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    };

    // Helper function to get current date
    const getCurrentDate = () => {
      return new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    };

    // Create PDF document - Letter size is 8.5 x 11 inches
    const doc = new PDFDocument({
      size: 'Letter',
      margins: { top: 0, bottom: 0, left: 0, right: 0 }
    });

    // Set response headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="certificate-of-indigency-${Date.now()}.pdf"`);

    // Pipe PDF to response
    doc.pipe(res);

    // Constants for measurements (converting inches to points: 1 inch = 72 points)
    const PAGE_WIDTH = 8.5 * 72; // 612 points
    const PAGE_HEIGHT = 11 * 72; // 792 points
    const HEADER_HEIGHT = 1.58 * 72; // ~114 points
    const LEFT_SIDEBAR_WIDTH = 2.4 * 72; // ~173 points
    const RIGHT_CONTENT_WIDTH = 6.1 * 72; // ~439 points

    // ===== HEADER SECTION =====
    const headerY = 20;

    // LEFT LOGO - Kalusugan (circular logo)
    const leftLogoSize = 80; // Adjust size to match image
    const leftLogoX = 30;
    const leftLogoY = headerY + 10;
    
    try {
      const kalusuganhLogoPath = path.join(__dirname, 'images/kalusugan.png');
      if (fs.existsSync(kalusuganhLogoPath)) {
        doc.image(kalusuganhLogoPath, leftLogoX, leftLogoY, { 
          width: leftLogoSize, 
          height: leftLogoSize,
          fit: [leftLogoSize, leftLogoSize]
        });
      }
    } catch (error) {
      console.warn('Failed to load kalusugan logo:', error);
    }

    // CENTER TEXT
    const centerTextX = 190;
    const centerTextY = headerY + 5;

    doc.fontSize(8)
       .fillColor('#666666')
       .font('Times-Roman')
       .text('Republika ng Pilipinas', centerTextX, centerTextY, { width: 200, align: 'center' });

    doc.fontSize(9)
       .fillColor('#DC2626')
       .font('Times-Bold')
       .text('Tanggapan ng Sangguniang Barangay', centerTextX, centerTextY + 12, { width: 200, align: 'center' });

    doc.fontSize(11)
       .fillColor('#2563EB')
       .font('Times-Bold')
       .text('BARANGAY KALUSUGAN', centerTextX, centerTextY + 25, { width: 200, align: 'center' });

    doc.fontSize(8)
       .fillColor('#666666')
       .font('Times-Roman')
       .text('Area 21, District IV, Quezon City', centerTextX, centerTextY + 42, { width: 200, align: 'center' });

    doc.fontSize(8)
       .text('☎ 252-96-21', centerTextX, centerTextY + 55, { width: 200, align: 'center' });

    doc.fontSize(8)
       .fillColor('#2563EB')
       .text('Email: kalusugan2014@gmail.com', centerTextX, centerTextY + 68, { width: 200, align: 'center' });

    // MIDDLE LOGO - BGP (Bagong Pilipinas)
    const middleLogoWidth = 70;
    const middleLogoHeight = 60;
    const middleLogoX = 420;
    const middleLogoY = headerY + 15;
    
    try {
      const bgpLogoPath = path.join(__dirname, 'images/bgp.png');
      if (fs.existsSync(bgpLogoPath)) {
        doc.image(bgpLogoPath, middleLogoX, middleLogoY, { 
          width: middleLogoWidth, 
          height: middleLogoHeight,
          fit: [middleLogoWidth, middleLogoHeight]
        });
      }
    } catch (error) {
      console.warn('Failed to load BGP logo:', error);
    }

    // RIGHT LOGO - QC (triangle logo)
    const rightLogoWidth = 70;
    const rightLogoHeight = 70;
    const rightLogoX = 510;
    const rightLogoY = headerY + 10;
    
    try {
      const qcLogoPath = path.join(__dirname, 'images/qc.png');
      if (fs.existsSync(qcLogoPath)) {
        doc.image(qcLogoPath, rightLogoX, rightLogoY, { 
          width: rightLogoWidth, 
          height: rightLogoHeight,
          fit: [rightLogoWidth, rightLogoHeight]
        });
      }
    } catch (error) {
      console.warn('Failed to load QC logo:', error);
    }

    // ===== MAIN LAYOUT - LEFT SIDEBAR + RIGHT CONTENT =====
    const mainTopY = HEADER_HEIGHT + 10;

    // Draw vertical border between left sidebar and right content
    doc.strokeColor('#000000')
       .lineWidth(1.5)
       .moveTo(LEFT_SIDEBAR_WIDTH, mainTopY)
       .lineTo(LEFT_SIDEBAR_WIDTH, PAGE_HEIGHT - 20)
       .stroke();

    // ===== LEFT SIDEBAR =====
    let sidebarY = mainTopY + 5;

    // Barangay name header
    doc.fontSize(10)
       .fillColor('#1E3A8A')
       .font('Times-Bold')
       .text('BARANGAY KALUSUGAN', 10, sidebarY, { width: LEFT_SIDEBAR_WIDTH - 20, align: 'center' });

    sidebarY += 20;

    // Punong Barangay
    doc.fontSize(10)
       .fillColor('#2563EB')
       .font('Times-Bold')
       .text('Hon. Rocky DC. Rabanal', 10, sidebarY, { width: LEFT_SIDEBAR_WIDTH - 20, align: 'center' });

    sidebarY += 12;

    doc.fontSize(8)
       .fillColor('#DC2626')
       .font('Times-Bold')
       .text('Punong Barangay', 10, sidebarY, { width: LEFT_SIDEBAR_WIDTH - 20, align: 'center' });

    sidebarY += 20;

    // Kagawad header
    doc.fontSize(10)
       .fillColor('#DC2626')
       .font('Times-Bold')
       .text('Kagawad', 10, sidebarY, { width: LEFT_SIDEBAR_WIDTH - 20, align: 'center' });

    sidebarY += 15;

    // Committee Members (7 kagawad)
    const kagawad = [
      { name: 'Roderick M. Hara', committee: 'COMMITTEE ON LIVELIHOOD COOPERATIVE, INDUSTRY, AND SENIOR CITIZENS AFFAIRS' },
      { name: 'Christopher C. Serrano', committee: 'COMMITTEE ON DRUG ABUSE, PEACE AND ORDER, PUBLIC WELFARE AND SAFETY' },
      { name: 'Margaret Lyra Maruzzo', committee: 'COMMITTEE ON HEALTH, EDUCATION, GENDER AND DEVELOPMENT, AND FAMILY AFFAIRS' },
      { name: 'Ferdison D. Barbon', committee: 'COMMITTEE ON ETHICS AND GOOD GOVERNMENT, HUMAN RIGHTS ADVOCACY AND JUSTICE' },
      { name: 'Elissa R. Payumo', committee: 'COMMITTEE ON INFRASTRUCTURE, URBAN POOR, PUBLIC SERVICE, TRANSPORTATION, AND COMMUNICATION' },
      { name: 'Robin C. Porlaje', committee: 'COMMITTEE ON APPROPRIATIONS, BUDGET, FINANCE, WAYS AND MEANS' },
      { name: 'Reynaldo SJ. Seva', committee: 'COMMITTEE ON SANITATION AND BEAUTIFICATION, WASTE MANAGEMENT, AND ENVIRONMENTAL PROTECTION' }
    ];

    kagawad.forEach((member) => {
      doc.fontSize(9)
         .fillColor('#1D4ED8')
         .font('Times-Bold')
         .text(member.name, 10, sidebarY, { width: LEFT_SIDEBAR_WIDTH - 20, align: 'center', lineGap: 0 });

      sidebarY += 10;

      doc.fontSize(5.5)
         .fillColor('#374151')
         .font('Times-Bold')
         .text(member.committee, 10, sidebarY, { width: LEFT_SIDEBAR_WIDTH - 20, align: 'center', lineGap: 0 });

      sidebarY += 12;
    });

    sidebarY += 5;

    // Other Officials
    const otherOfficials = [
      { title: 'SK Chairman', name: 'John Vincent D. Abaño' },
      { title: 'Kalihim', name: 'Corazon L. Prado' },
      { title: 'Ingat Yaman', name: 'Fritzie U. Ulpindo' },
      { title: 'B.P.S.O. Executive Officer', name: 'Elmer Z. Pinca' }
    ];

    otherOfficials.forEach((official) => {
      doc.fontSize(7)
         .fillColor('#DC2626')
         .font('Times-Bold')
         .text(official.title, 10, sidebarY, { width: LEFT_SIDEBAR_WIDTH - 20, align: 'center', lineGap: 0 });

      sidebarY += 9;

      doc.fontSize(9)
         .fillColor('#1D4ED8')
         .font('Times-Bold')
         .text(official.name, 10, sidebarY, { width: LEFT_SIDEBAR_WIDTH - 20, align: 'center', lineGap: 0 });

      sidebarY += 12;
    });

    // ===== RIGHT CONTENT AREA =====
    const contentX = LEFT_SIDEBAR_WIDTH + 30;
    const contentWidth = RIGHT_CONTENT_WIDTH - 60;
    let contentY = mainTopY + 10;

    // TITLE
    doc.fontSize(13)
       .fillColor('#000000')
       .font('Times-Bold')
       .text('CERTIFICATE OF INDIGENCY', contentX, contentY, { width: contentWidth, align: 'center' });

    contentY += 35;

    // Opening statement
    doc.fontSize(10)
       .fillColor('#000000')
       .font('Times-Roman')
       .text('This is to certify that below name is a resident of this Barangay.', contentX, contentY, { width: contentWidth, align: 'center' });

    contentY += 30;

    // Information Fields with underlines
    const fullName = data.first_name ? `${data.first_name} ${data.middle_name || ''} ${data.last_name || ''} ${data.suffix || ''}`.trim() : '';
    const birthdayAge = data.date_of_birth ? `${formatDate(data.date_of_birth)} / ${data.age || ''}` : '';
    const civilStatus = data.civil_status ? data.civil_status.charAt(0).toUpperCase() + data.civil_status.slice(1) : '';
    const address = data.address || '';

    const fields = [
      { label: 'Name:', value: fullName },
      { label: 'Birthday/Age:', value: birthdayAge },
      { label: 'Civil Status:', value: civilStatus },
      { label: 'Address:', value: address }
    ];

    fields.forEach(field => {
      doc.fontSize(10)
         .font('Times-Bold')
         .fillColor('#000000')
         .text(field.label, contentX, contentY, { continued: false, width: 80 });
      
      doc.font('Times-Roman')
         .text(field.value, contentX + 85, contentY, { width: contentWidth - 85 });

      // Draw underline
      doc.moveTo(contentX + 80, contentY + 14)
         .lineTo(contentX + contentWidth, contentY + 14)
         .stroke();

      contentY += 22;
    });

    contentY += 3;

    // Purpose field
    doc.fontSize(10)
       .font('Times-Bold')
       .text('Purpose:', contentX, contentY, { continued: false, width: 80 });
    
    doc.font('Times-Roman')
       .text(data.purpose || '', contentX + 85, contentY, { width: contentWidth - 85 });

    // Draw underline
    doc.moveTo(contentX + 80, contentY + 14)
       .lineTo(contentX + contentWidth, contentY + 14)
       .stroke();

    contentY += 30;

    // Indigency statement
    doc.fontSize(10)
       .font('Times-Roman')
       .fillColor('#000000')
       .text('Further certify that the above-named applicant ', contentX + 20, contentY, { continued: true, align: 'justify', width: contentWidth - 20 })
       .font('Times-Bold')
       .text('has low/no income', { continued: true })
       .font('Times-Roman')
       .text(' and belongs to one of the many indigent families in our barangay.', { align: 'justify', width: contentWidth - 20 });

    contentY += 35;

    // Date and Place Issued
    doc.fontSize(10)
       .font('Times-Bold')
       .text('Date Issued:', contentX, contentY, { continued: false, width: 80 });
    
    doc.font('Times-Roman')
       .text(getCurrentDate(), contentX + 85, contentY, { width: contentWidth - 85 });

    // Draw underline
    doc.moveTo(contentX + 80, contentY + 14)
       .lineTo(contentX + contentWidth, contentY + 14)
       .stroke();

    contentY += 22;

    doc.fontSize(10)
       .font('Times-Bold')
       .text('Place Issued:', contentX, contentY, { continued: false, width: 80 });
    
    doc.font('Times-Bold')
       .text('Barangay Kalusugan, Quezon City', contentX + 85, contentY, { width: contentWidth - 85 });

    // Draw underline
    doc.moveTo(contentX + 80, contentY + 14)
       .lineTo(contentX + contentWidth, contentY + 14)
       .stroke();

    contentY += 60;

    // Signature Section
    const signatureWidth = 250;
    const signatureX = contentX + (contentWidth - signatureWidth) / 2;

    // Signature line
    doc.moveTo(signatureX, contentY)
       .lineTo(signatureX + signatureWidth, contentY)
       .lineWidth(1.5)
       .stroke();

    contentY += 8;

    // Official name
    doc.fontSize(11)
       .font('Times-Bold')
       .fillColor('#000000')
       .text(officialsMap[1]?.name || 'HON. ROCKY DELA CRUZ RABANAL', signatureX, contentY, { width: signatureWidth, align: 'center' });

    contentY += 14;

    // Position
    doc.fontSize(9)
       .font('Times-Roman')
       .text('Punong Barangay', signatureX, contentY, { width: signatureWidth, align: 'center' });

    // End PDF
    doc.end();

  } catch (error) {
    console.error('Certificate of Indigency PDF generation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate PDF'
    });
  }
});

// Generate Residency Certificate PDF using PDFKit
router.post('/residency/generate-pdf', optionalAuth, async (req, res) => {
  try {
    const path = require('path');
    const fs = require('fs');
    const data = req.body;

    // Check for 6-month restriction
    const residentName = data.first_name ? `${data.first_name} ${data.middle_name || ''} ${data.last_name || ''}`.trim() : '';
    if (residentName) {
      const recentCertificate = await CertificateLog.checkRecentCertificate(residentName, 'Certificate of Residency', 6);
      if (recentCertificate) {
        const lastDate = new Date(recentCertificate.created_at);
        const now = new Date();
        const diffTime = Math.abs(now - lastDate);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        const daysUntilEligible = 180 - diffDays;

        return res.status(400).json({
          success: false,
          message: `A Certificate of Residency was already issued to ${residentName} on ${lastDate.toLocaleDateString()}. Residents can only request one certificate of this type every 6 months. Please wait ${daysUntilEligible} more days before requesting again.`
        });
      }
    }

    // Log the certificate generation to certificate_logs table
    try {
      await CertificateLog.create({
        resident_id: data.resident_id || null,
        resident_name: residentName || 'Unknown',
        resident_address: data.address || 'Unknown',
        certificate_type: 'Certificate of Residency',
        purpose: data.purpose || 'Certificate of Residency',
        generated_by: req.user ? req.user.username : 'System'
      });
    } catch (logError) {
      console.warn('Failed to log certificate generation:', logError);
      // Continue with PDF generation even if logging fails
    }

    // Save resident data to resident_details table if it doesn't already exist (without validation)
    if (data.first_name && data.last_name && data.date_of_birth) {
      try {
        // Check if resident already exists
        const existingResident = await ResidentDetails.checkDuplicate(
          data.first_name,
          data.last_name,
          data.age || '',
          data.date_of_birth
        );

        if (!existingResident) {
          // Transform data to match resident_details schema
          const residentData = {
            first_name: data.first_name,
            middle_name: data.middle_name || '',
            last_name: data.last_name,
            suffix: data.suffix || '',
            full_name: data.first_name ? `${data.first_name} ${data.middle_name || ''} ${data.last_name || ''} ${data.suffix || ''}`.trim() : '',
            address: data.address || '',
            age: data.age || '',
            civil_status: data.civil_status ? data.civil_status.charAt(0).toUpperCase() + data.civil_status.slice(1) : '',
            date_of_birth: data.date_of_birth,
            gender: data.gender ? data.gender.charAt(0).toUpperCase() + data.gender.slice(1) : '',
            occupation: data.occupation || '',
            citizenship: data.citizenship || 'Filipino',
            religion: data.religion || 'Catholic',
            contact_no: data.contact_no || '',
            place_of_birth: data.place_of_birth || '',
            province: data.province || 'Quezon City',
            pwd: data.pwd === true || data.pwd === 'yes' || data.pwd === 'true',
            tenant: data.tenant === true || data.tenant === 'yes' || data.tenant === 'true',
            living_with_relative: data.living_with_relative === true || data.living_with_relative === 'yes' || data.living_with_relative === 'true',
            registered_voter: data.registered_voter === true || data.registered_voter === 'yes' || data.registered_voter === 'true',
            house_owner: data.house_owner === true || data.house_owner === 'yes' || data.house_owner === 'true',
            kasambahay: data.kasambahay === true || data.kasambahay === 'yes' || data.kasambahay === 'true',
            educational_attainment: data.educational_attainment || '',
            employment_status: data.employment_status || '',
            years_residing: data.years_residing || '',
            certificate_type: 'Certificate of Residency',
            purpose: data.purpose || 'Certificate of Residency'
          };

          await ResidentDetails.create(residentData);
        }
      } catch (residentError) {
        console.warn('Failed to save resident data:', residentError);
        // Continue with PDF generation even if resident saving fails
      }
    }

    // Fetch officials data
    let officialsMap = {};
    try {
      const officials = await Official.getAllOfficials();
      officials.forEach(official => {
        officialsMap[official.position_order] = official;
      });
    } catch (error) {
      console.warn('Failed to fetch officials for PDF, using defaults:', error);
    }

    // Helper function to format date
    const formatDate = (dateString) => {
      if (!dateString) return '';
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    };

    // Helper function to get current date
    const getCurrentDate = () => {
      return new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    };

    // Helper function to get day of month
    const getDayOfMonth = () => {
      const date = new Date();
      return date.getDate();
    };

    // Helper function to get month and year
    const getMonthYear = () => {
      const date = new Date();
      return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    };

    // Create PDF document - A4 size
    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: 40, bottom: 40, left: 40, right: 40 }
    });

    // Set response headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="certificate-of-residency-${Date.now()}.pdf"`);

    // Pipe PDF to response
    doc.pipe(res);

    // Constants for A4 size
    const PAGE_WIDTH = 595.28; // A4 width in points
    const PAGE_HEIGHT = 841.89; // A4 height in points
    const MARGIN = 40;
    const CONTENT_WIDTH = PAGE_WIDTH - (MARGIN * 2);

    let yPos = MARGIN;

    // ===== HEADER SECTION =====
    const headerY = yPos;

    // LEFT LOGO - Kalusugan seal (151px)
    const leftLogoSize = 70;
    const leftLogoX = MARGIN + 10;
    const leftLogoY = headerY;
    
    try {
      const kalusuganhLogoPath = path.join(__dirname, '../public/images/kalusugan.png');
      if (fs.existsSync(kalusuganhLogoPath)) {
        doc.image(kalusuganhLogoPath, leftLogoX, leftLogoY, { 
          width: leftLogoSize, 
          height: leftLogoSize
        });
      }
    } catch (error) {
      console.warn('Failed to load kalusugan logo:', error);
    }

    // CENTER TEXT
    const centerTextX = 150;
    const centerTextY = headerY + 5;

    doc.fontSize(8)
       .fillColor('#666666')
       .font('Times-Roman')
       .text('Republika ng Pilipinas', centerTextX, centerTextY, { width: 240, align: 'center' });

    doc.fontSize(9)
       .fillColor('#DC2626')
       .font('Times-Bold')
       .text('Tanggapan ng Sangguniang Barangay', centerTextX, centerTextY + 12, { width: 240, align: 'center' });

    doc.fontSize(11)
       .fillColor('#2563EB')
       .font('Times-Bold')
       .text('BARANGAY KALUSUGAN', centerTextX, centerTextY + 26, { width: 240, align: 'center' });

    doc.fontSize(7)
       .fillColor('#666666')
       .font('Times-Roman')
       .text('Area 21, District IV, Quezon City', centerTextX, centerTextY + 42, { width: 240, align: 'center' });

    doc.fontSize(7)
       .text('☎ 252-96-21', centerTextX, centerTextY + 53, { width: 240, align: 'center' });

    doc.fontSize(7)
       .fillColor('#2563EB')
       .text('Email: kalusugan2014@gmail.com', centerTextX, centerTextY + 64, { width: 240, align: 'center' });

    // MIDDLE LOGO - BGP (181px x 150px)
    const middleLogoWidth = 60;
    const middleLogoHeight = 55;
    const middleLogoX = 410;
    const middleLogoY = headerY + 8;
    
    try {
      const bgpLogoPath = path.join(__dirname, '../public/images/bgp.png');
      if (fs.existsSync(bgpLogoPath)) {
        doc.image(bgpLogoPath, middleLogoX, middleLogoY, { 
          width: middleLogoWidth, 
          height: middleLogoHeight
        });
      }
    } catch (error) {
      console.warn('Failed to load BGP logo:', error);
    }

    // RIGHT LOGO - QC (181px x 180px)
    const rightLogoWidth = 60;
    const rightLogoHeight = 65;
    const rightLogoX = 490;
    const rightLogoY = headerY + 5;
    
    try {
      const qcLogoPath = path.join(__dirname, '../public/images/qc.png');
      if (fs.existsSync(qcLogoPath)) {
        doc.image(qcLogoPath, rightLogoX, rightLogoY, { 
          width: rightLogoWidth, 
          height: rightLogoHeight
        });
      }
    } catch (error) {
      console.warn('Failed to load QC logo:', error);
    }

    yPos = headerY + 80;

    // Horizontal line after header
    doc.strokeColor('#374151')
       .lineWidth(3)
       .moveTo(MARGIN, yPos)
       .lineTo(PAGE_WIDTH - MARGIN, yPos)
       .stroke();

    yPos += 15;

    // ===== TITLE =====
    doc.fontSize(16)
       .fillColor('#000000')
       .font('Times-Bold')
       .text('CERTIFICATE OF RESIDENCY', MARGIN, yPos, { 
         width: CONTENT_WIDTH, 
         align: 'center'
       });

    yPos += 30;

    // ===== BODY CONTENT =====
    const contentMargin = MARGIN + 80; // px-20 equivalent
    const contentWidth = CONTENT_WIDTH - 160;

    doc.fontSize(12)
       .fillColor('#000000')
       .font('Times-Bold')
       .text('TO WHOM IT MAY CONCERN:', contentMargin, yPos);

    yPos += 20;

    // Main paragraph with inline formatting
    const fullName = data.first_name ? `${data.first_name} ${data.middle_name || ''} ${data.last_name || ''}`.trim().toUpperCase() : 'ANA TORRES GONZALES';
    const birthDate = formatDate(data.date_of_birth) || 'MAY 11, 1989';
    const civilStatus = data.civil_status ? data.civil_status.charAt(0).toUpperCase() + data.civil_status.slice(1) : 'Married';
    const address = data.address || '121 Santos Lane, Quezon City';
    const yearsResiding = data.years_residing || '1922';

    const indentX = contentMargin + 30;
    
    doc.fontSize(12)
       .font('Times-Roman')
       .text('This is to certify that ', indentX, yPos, { continued: true, width: contentWidth - 30 })
       .font('Times-Bold')
       .text(fullName, { continued: true, underline: false })
       .font('Times-Roman')
       .text(', born on ', { continued: true })
       .font('Times-Bold')
       .text(birthDate, { continued: true, underline: true })
       .font('Times-Roman')
       .text(', ', { continued: true })
       .font('Times-Bold')
       .text(civilStatus, { continued: true, underline: true })
       .font('Times-Roman')
       .text(' is a ', { continued: true })
       .font('Times-Bold')
       .text('bonafide', { continued: true })
       .font('Times-Roman')
       .text(' resident of ', { continued: true })
       .font('Times-Bold')
       .text(address, { continued: true, underline: true })
       .font('Times-Roman')
       .text(' since ', { continued: true })
       .font('Times-Bold')
       .text(yearsResiding, { continued: true, underline: true })
       .font('Times-Roman')
       .text(' up to present.', { align: 'justify', width: contentWidth - 30 });

    yPos += 55;

    // Second paragraph
    doc.fontSize(12)
       .font('Times-Roman')
       .text('The undersigned has certified that after a reasonable inquiry, I have verified the authenticity of barangay residency showing that the applicant has been residing in the barangay for at least six (6) months prior to the application of this Affidavit of Residency.', indentX, yPos, { 
         align: 'justify', 
         width: contentWidth - 30 
       });

    yPos += 55;

    // Third paragraph with purpose
    const purpose = data.purpose ? data.purpose.toUpperCase() : 'SENIOR ID PURPOSE';
    
    doc.fontSize(12)
       .font('Times-Roman')
       .text('This certification is issued upon the request of the above-named person as a supporting document for ', indentX, yPos, { 
         continued: true,
         align: 'justify', 
         width: contentWidth - 30 
       })
       .font('Times-Bold')
       .text(purpose, { underline: true, continued: true })
       .font('Times-Roman')
       .text('.', { align: 'justify', width: contentWidth - 30 });

    yPos += 50;

    // Issued date
    doc.fontSize(12)
       .font('Times-Roman')
       .text('Issued this ', contentMargin, yPos, { continued: true })
       .font('Times-Bold')
       .text(getDayOfMonth().toString(), { underline: true, continued: true })
       .font('Times-Roman')
       .text(' day of ', { continued: true })
       .font('Times-Bold')
       .text(getMonthYear(), { underline: true, continued: true })
       .font('Times-Roman')
       .text(' at Barangay Kalusugan, District IV, Quezon City.');

    yPos += 30;

    // ===== TWO COLUMN LAYOUT =====
    const leftColX = contentMargin;
    const rightColX = PAGE_WIDTH / 2 + 20;
    const colWidth = (PAGE_WIDTH - contentMargin - MARGIN - 40) / 2;

    // LEFT COLUMN
    let leftY = yPos;

    // Photo and Thumbmark boxes
    const boxSize = 100;
    const photoX = leftColX;
    const thumbX = leftColX + boxSize + 30;

    // Photo box
    doc.rect(photoX, leftY, boxSize, boxSize)
       .strokeColor('#60A5FA')
       .lineWidth(2)
       .stroke();
    
    doc.fontSize(7)
       .fillColor('#000000')
       .font('Times-Bold')
       .text('APPLICANT PHOTO', photoX, leftY + boxSize + 5, { width: boxSize, align: 'center' });

    // Thumbmark box
    doc.rect(thumbX, leftY, boxSize, boxSize)
       .strokeColor('#60A5FA')
       .lineWidth(2)
       .stroke();
    
    doc.fontSize(7)
       .font('Times-Bold')
       .text('APPLICANT THUMBMARK', thumbX, leftY + boxSize + 5, { width: boxSize, align: 'center' });

    leftY += boxSize + 25;

    // Issuance details
    doc.fontSize(12)
       .font('Times-Roman')
       .text('Issued At: ', leftColX, leftY, { continued: true })
       .font('Times-Bold')
       .text('Barangay Kalusugan Hall', { underline: true });

    leftY += 18;

    doc.fontSize(12)
       .font('Times-Roman')
       .text('Issued On: ', leftColX, leftY, { continued: true })
       .font('Times-Bold')
       .text(getCurrentDate(), { underline: true });

    leftY += 18;

    doc.fontSize(12)
       .font('Times-Roman')
       .text('Valid Until: ', leftColX, leftY, { continued: true })
       .font('Times-Bold')
       .text(getCurrentDate() + ' (6 months)', { underline: true });

    leftY += 25;

    // Notes
    doc.fontSize(9)
       .font('Times-Roman')
       .text('• This certification is not valid without Original Barangay Dry Seal, Barangay Chairman Signature / Stamp.', leftColX, leftY, { width: colWidth });

    leftY += 20;

    doc.fontSize(9)
       .text('• Officials and applicants who will submit false certification or documents shall be held liable for administrative / criminal liabilities.', leftColX, leftY, { width: colWidth });

    // RIGHT COLUMN
    let rightY = yPos;

    // Applicant signature line
    doc.moveTo(rightColX, rightY + 40)
       .lineTo(rightColX + colWidth - 20, rightY + 40)
       .lineWidth(2)
       .stroke();

    doc.fontSize(10)
       .font('Times-Roman')
       .text("Applicant's Signature", rightColX, rightY + 45, { width: colWidth - 20, align: 'center' });

    rightY += 70;

    // Official signature line
    doc.moveTo(rightColX, rightY + 40)
       .lineTo(rightColX + colWidth - 20, rightY + 40)
       .lineWidth(2)
       .stroke();

    rightY += 48;

    doc.fontSize(12)
       .font('Times-Bold')
       .fillColor('#000000')
       .text(officialsMap[1]?.name || 'HON. ROCKY DC. RABANAL', rightColX, rightY, { width: colWidth - 20, align: 'center' });

    rightY += 16;

    doc.fontSize(11)
       .font('Times-Roman')
       .text('Punong Barangay', rightColX, rightY, { width: colWidth - 20, align: 'center' });

    rightY += 30;

    // Watermark seal
    try {
      const sealPath = path.join(__dirname, '../public/images/kalusugan.png');
      if (fs.existsSync(sealPath)) {
        doc.save();
        doc.opacity(0.3);
        const sealSize = 80;
        const sealX = rightColX + (colWidth - sealSize) / 2 - 10;
        doc.image(sealPath, sealX, rightY, { 
          width: sealSize, 
          height: sealSize 
        });
        doc.restore();
      }
    } catch (error) {
      console.warn('Failed to load watermark seal:', error);
    }

    rightY += 90;

    // Footer info
    doc.fontSize(9)
       .fillColor('#000000')
       .font('Times-Roman')
       .text('Prepared by: ', rightColX, rightY, { continued: true })
       .font('Times-Bold')
       .text(data.prepared_by || 'Analyn Bose', { underline: true });

    rightY += 14;

    doc.fontSize(9)
       .font('Times-Roman')
       .text('Reference Number: ', rightColX, rightY, { continued: true })
       .font('Times-Bold')
       .text(data.reference_number || 'UC 001-25', { underline: true });

    rightY += 14;

    doc.fontSize(9)
       .font('Times-Roman')
       .text('Document File: ', rightColX, rightY, { continued: true })
       .font('Times-Bold')
       .text(data.document_file || 'UC 2025-01', { underline: true });

    rightY += 20;

    doc.fontSize(7)
       .font('Times-Bold')
       .text('Not Valid Without Official Notarial Seal', rightColX, rightY, { width: colWidth - 20, align: 'right' });

    // ===== OFFICIALS DIRECTORY (Bottom) =====
    yPos = PAGE_HEIGHT - 115;

    // Top border line
    doc.strokeColor('#000000')
       .lineWidth(2)
       .moveTo(MARGIN, yPos)
       .lineTo(PAGE_WIDTH - MARGIN, yPos)
       .stroke();

    yPos += 8;

    // Officials grid (4 columns, 3 rows)
    const officials = [
      { name: 'HON.ROCKY DC. RABANAL', position: 'Punong Barangay' },
      { name: 'Kgd. Roderick M. Hara', position: 'Committee On Livelihood Cooperative, Industry, And Senior Citizens Affairs' },
      { name: 'Kgd. Christopher C. Serrano', position: 'Committee On Drug Abuse, Peace And Order, Public Welfare And Safety' },
      { name: 'Kgd. Margaret Lyra Maruzzo', position: 'Committee on Health, Education, Gender and Development, And Family Affairs' },
      { name: 'Kgd. Ferdison D. Barbon', position: 'Committee On Ethics and Good Government, Human Rights Advocacy And Justice' },
      { name: 'Kgd. Elissa R. Payumo', position: 'Committee On Infrastructure, Urban Poor, Public Service, Transportation, And Communication' },
      { name: 'Kgd. Robin C. Porlaje', position: 'Committee On Appropriations, Budget Finance, Ways And Means' },
      { name: 'Kgd. Reynaldo SJ. Seva', position: 'Committee On Sanitation And Beautification, Waste Management, And Environmental' },
      { name: 'Corazon L. Prado', position: 'Secretary' },
      { name: 'Fritzie F. Ulpindo', position: 'Treasurer' },
      { name: 'Elmer Z. Pinca', position: 'BPSO Ex-O' },
      { name: 'John Vincent D. Aliado', position: 'SK Chairman' }
    ];

    const numCols = 4;
    const officialColWidth = CONTENT_WIDTH / numCols;
    let officialIndex = 0;

    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < numCols; col++) {
        if (officialIndex < officials.length) {
          const official = officials[officialIndex];
          const xOffset = MARGIN + (col * officialColWidth);
          const yOffset = yPos + (row * 30);

          doc.fontSize(7)
             .fillColor('#2563EB')
             .font('Times-Bold')
             .text(official.name, xOffset, yOffset, { width: officialColWidth - 8 });

          doc.fontSize(6)
             .fillColor('#000000')
             .font('Times-Roman')
             .text(official.position, xOffset, yOffset + 9, { width: officialColWidth - 8 });

          officialIndex++;
        }
      }
    }

    // End PDF
    doc.end();

  } catch (error) {
    console.error('Certificate of Residency PDF generation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate PDF'
    });
  }
});

// Generate Kasambahay Certificate of Employment PDF using PDFKit
router.post('/kasambahay-certificate/generate-pdf', optionalAuth, async (req, res) => {
  try {
    const data = req.body;

    // Check for 6-month restriction
    const residentName = data.name || '';
    if (residentName) {
      const recentCertificate = await CertificateLog.checkRecentCertificate(residentName, 'Certificate of Employment (Kasambahay)', 6);
      if (recentCertificate) {
        const lastDate = new Date(recentCertificate.created_at);
        const now = new Date();
        const diffTime = Math.abs(now - lastDate);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        const daysUntilEligible = 180 - diffDays;

        return res.status(400).json({
          success: false,
          message: `A Certificate of Employment (Kasambahay) was already issued to ${residentName} on ${lastDate.toLocaleDateString()}. Residents can only request one certificate of this type every 6 months. Please wait ${daysUntilEligible} more days before requesting again.`
        });
      }
    }

    // Log the certificate generation
    try {
      await CertificateLog.create({
        resident_id: data.resident_id || null,
        resident_name: residentName || 'Unknown',
        resident_address: data.address || 'Unknown',
        certificate_type: 'Certificate of Employment (Kasambahay)',
        purpose: data.purpose || 'Unknown',
        generated_by: req.user ? req.user.username : 'System'
      });
    } catch (logError) {
      console.warn('Failed to log certificate generation:', logError);
      // Continue with PDF generation even if logging fails
    }

    // Fetch officials data
    let officialsMap = {};
    try {
      const officials = await Official.getAllOfficials();
      officials.forEach(official => {
        officialsMap[official.position_order] = official;
      });
    } catch (error) {
      console.warn('Failed to fetch officials for PDF, using defaults:', error);
    }

    // Create PDF document
    const doc = new PDFDocument({
      size: 'Letter',
      margins: { top: 50, bottom: 50, left: 50, right: 50 }
    });

    // Set response headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="kasambahay-certificate-${Date.now()}.pdf"`);

    // Pipe PDF to response
    doc.pipe(res);

    // Set font
    doc.font('Times-Roman');

    // Draw header
    const centerX = doc.page.width / 2;
    doc.fontSize(13).text('REPUBLIKA NG PILIPINAS', 0, 50, { align: 'center' });
    doc.fontSize(13).text('Lungsod Quezon', 0, 70, { align: 'center' });
    doc.fontSize(13).text('Tanggapan ng Sangguniang Barangay', 0, 90, { align: 'center' });
    doc.fontSize(16).text('BARANGAY KALUSUGAN', 0, 110, { align: 'center' });
    doc.fontSize(10).text('Area 21, District IV, Quezon City', 0, 130, { align: 'center' });
    doc.fontSize(10).text('☎ 252-96-21', 0, 145, { align: 'center' });
    doc.fontSize(10).text('Email: kalusugan2014@gmail.com', 0, 160, { align: 'center' });

    // Draw horizontal line
    doc.moveTo(50, 180).lineTo(562, 180).stroke();

    // Title
    doc.fontSize(16).text('C E R T I F I C A T I O N', 0, 200, { align: 'center', underline: true });

    // Body content
    doc.fontSize(12).text('To Whom It May Concern:', 50, 230, { italic: true });

    const bodyText = `This is to certify that below name is a bonafide resident of this Barangay and who is personally known to me to be a law – abiding citizen and of good moral character. That of my own personal knowledge, he / she has not committed, nor been involved in any kind of unlawful activities in this Barangay.`;
    doc.fontSize(12).text(bodyText, 50, 250, { align: 'justify', width: 512 });

    // Information fields
    let yPos = 320;
    const fields = [
      { label: 'Name:', value: data.name || '' },
      { label: 'Birthday/Age:', value: data.date_of_birth ? `${new Date(data.date_of_birth).toLocaleDateString()} / ${data.age || ''}` : '' },
      { label: 'Civil Status:', value: data.civil_status || '' },
      { label: 'Address:', value: data.address || '' }
    ];

    fields.forEach(field => {
      doc.fontSize(12).font('Times-Bold').text(field.label, 50, yPos);
      doc.fontSize(12).font('Times-Roman').text(field.value, 150, yPos);
      yPos += 25;
    });

    // Purpose section
    doc.fontSize(11).text('This certification is being issued upon the request of the above – named applicant for:', 50, yPos, { align: 'justify', width: 512 });
    yPos += 25;

    // Checkboxes
    const checkboxes = [
      'EMPLOYMENT ( Local / Abroad )',
      'Application for ( NEW / RENEWAL ) of PWD ID / SENIOR CITIZEN ID / SOLO PARENT ID',
      'PHILHEALTH / OPEN BANK ACCOUNT / POSTAL ID / T.I.N.',
      'OTHERS:'
    ];

    checkboxes.forEach((checkbox, index) => {
      doc.rect(50, yPos + 5, 12, 12).stroke();
      doc.fontSize(11).text(checkbox, 70, yPos);
      yPos += 20;
    });

    // Draw horizontal line
    doc.moveTo(50, yPos).lineTo(562, yPos).stroke();
    yPos += 10;

    // Date issued section
    doc.fontSize(11).font('Times-Bold').text('Date Issued:', 50, yPos);
    doc.rect(150, yPos, 200, 15).stroke();
    doc.fontSize(10).text('in Barangay Kalusugan, Quezon City', 360, yPos + 5);
    yPos += 30;

    doc.fontSize(11).font('Times-Bold').text('Place Issued:', 50, yPos);
    doc.rect(150, yPos, 200, 15).stroke();
    doc.fontSize(10).text('Barangay Kalusugan, Quezon City', 360, yPos + 5);
    yPos += 40;

    // Signature area
    doc.fontSize(12).text('Signed FOR and BY the approval of P/B ROCKY DELA CRUZ RABANAL', 50, yPos, { italic: true });
    doc.fontSize(10).text('(In case the Punong Barangay is unavailable)', 50, yPos + 15);
    yPos += 50;

    doc.fontSize(12).font('Times-Bold').text('HON.', 50, yPos);
    doc.rect(100, yPos - 5, 200, 20).stroke();
    doc.fontSize(12).text('Kagawad, Officer-On-Duty', 50, yPos + 25);

    // Right side signature
    doc.fontSize(10).text('(Applicant Right Thumb Mark)', 350, yPos - 10);
    doc.rect(350, yPos, 150, 50).stroke();
    doc.fontSize(11).font('Times-Bold').text('Received by:', 350, yPos + 60);
    doc.rect(450, yPos + 60, 100, 15).stroke();
    doc.fontSize(11).font('Times-Bold').text('Date:', 350, yPos + 85);
    doc.rect(400, yPos + 85, 150, 15).stroke();

    // Punong Barangay signature
    yPos += 120;
    doc.fontSize(13).font('Times-Bold').text(officialsMap[1]?.name || 'HON. ROCKY DELA CRUZ RABANAL', 0, yPos, { align: 'center' });
    doc.fontSize(12).font('Times-Bold').text('Punong Barangay', 0, yPos + 20, { align: 'center' });

    // Footer with officials
    yPos += 60;
    doc.moveTo(50, yPos).lineTo(562, yPos).stroke();
    yPos += 10;

    const footerText = 'Not Valid Without Official Barangay Seal';
    doc.fontSize(10).font('Times-Bold').text(footerText, 0, yPos, { align: 'right' });

    // End PDF
    doc.end();

  } catch (error) {
    console.error('Kasambahay Certificate PDF generation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate PDF'
    });
  }
});

// Backup all data to Excel file (admin only)
router.get('/backup-data', authenticateToken, async (req, res) => {
  try {
    // Import database connection
    const { getPool } = require('../config/database');
    const pool = getPool();

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Barangay Kalusugan System';
    workbook.lastModifiedBy = 'Admin';
    workbook.created = new Date();
    workbook.modified = new Date();

    // Get all data from different tables using direct pool queries
    const [personalDetails] = await pool.execute('SELECT * FROM resident_details ORDER BY created_at DESC');
    const [kasambahayRecords] = await pool.execute('SELECT * FROM kasambahay_registration ORDER BY created_at DESC');
    const [inhabitants] = await pool.execute('SELECT * FROM barangay_inhabitants ORDER BY created_at DESC');
    const [businessPermits] = await pool.execute('SELECT * FROM business_permits ORDER BY created_at DESC');
    const [officials] = await pool.execute('SELECT * FROM officials ORDER BY position_order');
    const [users] = await pool.execute('SELECT id, username, email, role, is_active, created_at, updated_at FROM users ORDER BY created_at DESC');

    // Helper function to add data to worksheet
    const addWorksheetData = (workbook, sheetName, data) => {
      if (!data || data.length === 0) return;

      const sheet = workbook.addWorksheet(sheetName);
      const headers = Object.keys(data[0]);
      sheet.addRow(headers);

      data.forEach(record => {
        const values = headers.map(header => {
          const value = record[header];
          // Convert dates to readable format
          if (value instanceof Date) {
            return value.toISOString().split('T')[0];
          }
          // Handle boolean values
          if (typeof value === 'boolean') {
            return value ? 'Yes' : 'No';
          }
          return value;
        });
        sheet.addRow(values);
      });

      // Style the header row
      const headerRow = sheet.getRow(1);
      headerRow.font = { bold: true };
      headerRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF4A90E2' }
      };
      headerRow.alignment = { horizontal: 'center' };

      // Auto-fit columns
      headers.forEach((header, index) => {
        const column = sheet.getColumn(index + 1);
        let maxLength = header.length;
        data.forEach(record => {
          const value = record[header]?.toString() || '';
          if (value.length > maxLength) maxLength = value.length;
        });
        column.width = Math.min(maxLength + 2, 50); // Max width of 50
      });
    };

    // Add all worksheets
    addWorksheetData(workbook, 'Personal Details', personalDetails);
    addWorksheetData(workbook, 'Kasambahay Registration', kasambahayRecords);
    addWorksheetData(workbook, 'Barangay Inhabitants', inhabitants);
    addWorksheetData(workbook, 'Business Permits', businessPermits);
    addWorksheetData(workbook, 'Officials', officials);
    addWorksheetData(workbook, 'Users', users);

    // Set response headers
    const fileName = `barangay-backup-${new Date().toISOString().split('T')[0]}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);

    // Write to buffer and send
    const buffer = await workbook.xlsx.writeBuffer();
    res.send(buffer);

  } catch (error) {
    console.error('Backup data error:', error);
    res.status(500).json({
      success: false,
      message: `Failed to create backup data: ${error.message}`
    });
  }
});

module.exports = router;
