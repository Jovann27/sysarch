import React from "react";
import { toast } from 'react-toastify';
import kalusugan from '../../../assets/kalusugan.png';
import qc from '../../../assets/qc.png';
import bgp from '../../../assets/bgp.png';

export default function Residency2({ formData = {}, onBack, onLogout }) {

  const handlePrint = async () => {
    try {
      // Transform form data to match API schema
      const transformedData = {
        ...formData,
        // Transform boolean fields
        pwd: formData.pwd === 'yes',
        tenant: formData.is_tenant === 'yes',
        living_with_relative: formData.living_with_relative === 'yes',
        registered_voter: formData.registered_voter === 'yes',
        house_owner: formData.house_owner === 'yes',
        kasambahay: formData.is_kasambahay === 'yes',
        // Transform gender to match schema
        gender: formData.gender ? formData.gender.charAt(0).toUpperCase() + formData.gender.slice(1) : undefined,
        // Transform civil status
        civil_status: formData.civil_status ? formData.civil_status.charAt(0).toUpperCase() + formData.civil_status.slice(1) : undefined,
        // Transform certificate type (always 'Clearance' for this component)
        certificate_type: 'Clearance',
        // Transform residency length to match schema
        residency_length: formData.years_residing === 'less_than_1' ? 'Less than 1 year' :
                         formData.years_residing === '1-5' ? '1-5 years' :
                         formData.years_residing === '6-10' ? '6-10 years' :
                         formData.years_residing === '11-20' ? 'More than 10 years' :
                         formData.years_residing === 'more_than_20' ? 'More than 10 years' :
                         formData.years_residing === 'since_birth' ? 'More than 10 years' :
                         undefined,
        // Transform employment status to match schema
        employment_status: formData.employment_status === 'employed' ? 'Employed' :
                          formData.employment_status === 'unemployed' ? 'Unemployed' :
                          formData.employment_status === 'self-employed' ? 'Self-Employed' :
                          formData.employment_status === 'student' ? 'Student' :
                          formData.employment_status === 'retired' ? 'Retired' :
                          undefined,
        // Transform educational attainment to match schema
        educational_attainment: formData.educational_attainment === 'elementary' ? 'Elementary' :
                               formData.educational_attainment === 'high_school' ? 'High School' :
                               formData.educational_attainment === 'college' ? 'College' :
                               formData.educational_attainment === 'vocational' ? 'Vocational' :
                               formData.educational_attainment === 'post_graduate' ? 'Postgraduate' :
                               undefined,
        // Add missing required fields
        citizenship: formData.citizenship,
        // Calculate age from date of birth if available
        age: formData.date_of_birth ? Math.floor((new Date() - new Date(formData.date_of_birth)) / (365.25 * 24 * 60 * 60 * 1000)) : undefined,
        religion: formData.religion,
        contact_no: formData.contact_no,
        province: formData.province,
        purpose: formData.purpose || 'Certificate of Residency',
        
        // Boolean fields
        pwd: formData.pwd === 'yes',
        tenant: formData.is_tenant === 'yes',
        house_owner_name: (formData.is_tenant === 'yes') ? formData.house_owner_name : undefined,
        living_with_relative: formData.living_with_relative === 'yes',
        relative_name: (formData.living_with_relative === 'yes') ? formData.relative_name : undefined,
        relative_relationship: (formData.living_with_relative === 'yes') ? formData.relative_relationship : undefined,
        registered_voter: formData.registered_voter === 'yes',
        house_owner: formData.house_owner === 'yes',
        kasambahay: formData.is_kasambahay === 'yes',
      };

      // Save resident data to database first
      const response = await fetch('/api/personal-details', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(transformedData),
      });

      const result = await response.json();

      if (result.success) {
        toast.success('Resident data saved successfully');
        
        // Generate PDF using pdfkit directly in frontend
        generatePDF(transformedData);
      } else {
        console.error('Backend validation errors:', result.errors);
        toast.error(result.message || 'Failed to save resident data');
      }
    } catch (error) {
      console.error('Error saving resident data:', error);
      toast.error('Failed to save resident data. Please try again.');
    }
  };

  // Function to generate PDF using pdfkit
  const generatePDF = async (data) => {
    try {
      // Import pdfkit dynamically
      const PDFDocument = (await import('pdfkit')).default;
      const blobStream = (await import('blob-stream')).default;

      // Create a new PDF document
      const doc = new PDFDocument({
        size: [612, 792], // 8.5in x 11in in points
        margins: { top: 100, bottom: 100, left: 100, right: 100 }
      });

      // Create blob stream
      const stream = doc.pipe(blobStream());

      // Set up document properties
      doc.info.Title = 'Certificate of Residency';
      doc.info.Author = 'Barangay Kalusugan';
      doc.info.Subject = 'Residency Certificate';
      doc.info.CreationDate = new Date();

      // Add content to PDF
      const fontSize = 11;
      let yPosition = 100;

      // Header section
      doc.font('Helvetica-Bold').fontSize(16).text('CERTIFICATE OF RESIDENCY', {
        align: 'center'
      });
      yPosition += 40;

      // Body content
      doc.font('Helvetica-Bold').fontSize(fontSize).text('To Whom This May Concern:', {
        align: 'left'
      });
      yPosition += 20;

      // Main content
      const applicantName = data.first_name ? `${data.first_name} ${data.middle_name || ''} ${data.last_name || ''}`.trim() : '___________________________';
      const age = data.age || '___';
      const civilStatus = data.civil_status || '_______________';
      const address = data.address || '_______________________________';
      const yearsResiding = data.years_residing || '___';

      const content = `This is to certify that ${applicantName}, ${age} years old, ${civilStatus}, is a bonafide resident of ${address} Quezon City, this barangay.

Further certify that ${applicantName} is a resident in this barangay for ${yearsResiding} years/months now up to present.

That of my own personal knowledge he / she did not commit any unlawful acts and has no derogatory record in our barangay.

This certification is being issued upon the request of the above-named applicant for ${data.purpose || '_______________________________'}.

Issued this ___ day of ______________ , ___ in Barangay Kalusugan, Quezon City.`;

      doc.font('Helvetica').fontSize(fontSize).text(content, {
        align: 'justify',
        lineGap: 4
      });
      yPosition += 150;

      // Signature section
      yPosition += 60;
      doc.moveTo(300, yPosition).lineTo(500, yPosition).stroke();
      yPosition += 20;
      
      doc.font('Helvetica-Bold').fontSize(fontSize).text('HON. ROCKY DELA CRUZ RABANAL', {
        align: 'center'
      });
      yPosition += 15;
      
      doc.font('Helvetica').fontSize(fontSize - 1).text('Punong Barangay', {
        align: 'center'
      });

      // End the document
      doc.end();

      // Wait for the stream to finish
      stream.on('finish', () => {
        const blob = stream.toBlob('application/pdf');
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `residency-certificate-${Date.now()}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        toast.success('PDF generated successfully');
        
        // Redirect back to dashboard after successful generation
        setTimeout(() => {
          onBack();
        }, 1000);
      });

    } catch (error) {
      console.error('PDF generation error:', error);
      toast.error('Failed to generate PDF');
    }
  };

  // Format date to readable format
  const formatDate = (dateString) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      // Check if date is valid
      if (isNaN(date.getTime())) return '';
      return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    } catch (error) {
      console.error('Date formatting error:', error);
      return '';
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      {onLogout && (
        <header className="bg-white shadow-sm border-b border-gray-200 print:hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center py-4">
              <div className="flex items-center gap-3">
                <div className="bg-green-600 text-white p-2 rounded-lg">
                  <span className="text-xl font-bold">🏛️</span>
                </div>
                <div>
                  <h1 className="text-xl font-bold text-gray-900">Barangay Kalusugan</h1>
                  <p className="text-sm text-gray-600">Certificate Generator</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900">Staff User</p>
                  <p className="text-xs text-gray-600">{new Date().toLocaleDateString()}</p>
                </div>
                <button onClick={onLogout} className="bg-red-50 text-red-600 px-4 py-2 rounded-lg hover:bg-red-100 transition-colors">
                  Logout
                </button>
              </div>
            </div>
          </div>
        </header>
      )}

      <div className="flex justify-center p-4">
        <div className="bg-white shadow-lg relative" style={{width: '8.5in', height: '11in', fontFamily: "'Bookman Old Style', Georgia, serif"}}>
          
          {/* TOP HEADER AREA - 1.58in height */}
                    <div className="flex items-center justify-between px-4 mb-4 relative z-10" style={{height: '1.58in', backgroundColor: '#ffffff'}}>
                      
                      {/* LEFT LOGO - 1.21 x 1.21 inches */}
                      <div className="flex-shrink-0 rounded-full flex items-center justify-center" style={{width: '151px', height: '151px'}}>
                        <img src={kalusugan} alt="Left Logo" style={{width: '100%', height: '100%', objectFit: 'contain'}} />
                      </div>
          
                      {/* CENTER TEXT - 1.12 x 3.14 inches */}
                      <div className="text-center px-3" style={{width: '314px', minHeight: '112px'}}>
                        <p className="text-xs font-medium text-gray-700 leading-tight">Republika ng Pilipinas</p>
                        <p className="text-sm font-bold text-red-600 tracking-wide leading-tight">Tanggapan ng Sangguniang Barangay</p>
                        <p className="text-base font-extrabold text-blue-600 tracking-wider leading-tight">BARANGAY KALUSUGAN</p>
                        <p className="text-xs text-gray-600 mt-1 leading-tight">Area 21, District IV, Quezon City</p>
                        <p className="text-xs text-gray-600 leading-tight">☎ 252-96-21</p>
                        <p className="text-xs text-blue-600 leading-tight">Email: kalusugan2014@gmail.com</p>
                      </div>
          
                      {/* MIDDLE RIGHT LOGO - 1.12 x 1.2 inches */}
                      <div className="flex-shrink-0 rounded-lg flex items-center justify-center" style={{width: '141px', height: '140px'}}>
                        <img src={bgp} alt="Middle Logo" style={{width: '100%', height: '100%', objectFit: 'contain'}} />
                      </div>
          
                      {/* RIGHT LOGO - 0.96 x 1.13 inches */}
                      <div className="flex-shrink-0 rounded-lg flex items-center justify-center" style={{width: '181px', height: '180px'}}>
                        <img src={qc} alt="Right Logo" style={{width: '100%', height: '100%', objectFit: 'contain'}} />
                      </div>
                    </div>

          {/* MAIN LAYOUT - LEFT SIDEBAR + MAIN CONTENT */}
          <div className="absolute" style={{top: '1.57in', left: 0, width: '8.5in', height: '8.98in', display: 'flex'}}>
            
            {/* LEFT SIDEBAR - 2.4in width */}
            <div className="border-r-2 border-black p-2 text-center overflow-hidden" style={{width: '2.4in', height: '8.98in', fontSize: '7pt', fontFamily: "'Bookman Old Style', Georgia, serif"}}>
              
              <div className="mb-1 py-1">
                <div className="text-sm font-bold text-blue-900 uppercase tracking-widest" style={{fontSize: '10pt', lineHeight: '1.3'}}>BARANGAY KALUSUGAN</div>
              </div>

              <div className="mb-1" style={{height: '0.15in'}}></div>

              <div className="mb-3">
                <div className="font-bold text-blue-600" style={{fontSize: '12pt'}}>Hon. Rocky DC. Rabanal</div>
                <div className="text-red-600 font-semibold" style={{fontSize: '12pt'}}>Punong Barangay</div>
              </div>

              <div className="mb-4">
                <div className="font-bold text-red-600" style={{fontSize: '12pt'}}>Kagawad</div>
              </div>

              {/* Committee Members */}
              <div style={{fontSize: '6.5pt', lineHeight: '1.4', marginBottom: '0.05in'}}>
                <div className="mb-4">
                  <div className="font-bold text-blue-700" style={{fontSize: '12pt'}}>Roderick M. Hara</div>
                  <div className="text-gray-700" style={{fontSize: '7pt'}}>COMMITTEE ON LIVELIHOOD COOPERATIVE, INDUSTRY, AND SENIOR CITIZENS AFFAIRS</div>
                </div>
                <div className="mb-4">
                  <div className="font-bold text-blue-700" style={{fontSize: '12pt'}}>Christopher C. Serrano</div>
                  <div className="text-gray-700" style={{fontSize: '7pt'}}>COMMITTEE ON DRUG ABUSE, PEACE AND ORDER, PUBLIC WELFARE AND SAFETY</div>
                </div>
                <div className="mb-4">
                  <div className="font-bold text-blue-700" style={{fontSize: '12pt'}}>Margaret Lyra Maruzzo</div>
                  <div className="text-gray-700" style={{fontSize: '7pt'}}>COMMITTEE ON HEALTH, EDUCATION, GENDER AND DEVELOPMENT, AND FAMILY AFFAIRS</div>
                </div>
                <div className="mb-4">
                  <div className="font-bold text-blue-700" style={{fontSize: '12pt'}}>Ferdison D. Barbon</div>
                  <div className="text-gray-700" style={{fontSize: '7pt'}}>COMMITTEE ON ETHICS AND GOOD GOVERNMENT, HUMAN RIGHTS ADVOCACY AND JUSTICE</div>
                </div>
                <div className="mb-4">
                  <div className="font-bold text-blue-700" style={{fontSize: '12pt'}}>Elissa R. Payumo</div>
                  <div className="text-gray-700" style={{fontSize: '7pt'}}>COMMITTEE ON INFRASTRUCTURE, URBAN POOR, PUBLIC SERVICE, TRANSPORTATION, AND COMMUNICATION</div>
                </div>
                <div className="mb-4">
                  <div className="font-bold text-blue-700" style={{fontSize: '12pt'}}>Robin C. Porlaje</div>
                  <div className="text-gray-700" style={{fontSize: '7pt'}}>COMMITTEE ON APPROPRIATIONS, BUDGET, FINANCE, WAYS AND MEANS</div>
                </div>
                <div className="mb-4">
                  <div className="font-bold text-blue-700" style={{fontSize: '12pt'}}>Reynaldo SJ. Seva</div>
                  <div className="text-gray-700" style={{fontSize: '7pt'}}>COMMITTEE ON SANITATION AND BEAUTIFICATION, WASTE MANAGEMENT, AND ENVIRONMENTAL PROTECTION</div>
                </div>
              </div>

              {/* Other Officials */}
              <div style={{fontSize: '6.5pt', lineHeight: '1.4', marginTop: '0.1in'}}>
                <div className="mb-1">
                  <div className="font-bold text-red-600" style={{fontSize: '11pt'}}>SK Chairman</div>
                  <div className="font-bold text-blue-700" style={{fontSize: '11pt'}}>John Vincent D. Abaño</div>
                </div>
                <div className="mb-1">
                  <div className="font-bold text-red-600" style={{fontSize: '11pt'}}>Kalihim</div>
                  <div className="font-bold text-blue-700" style={{fontSize: '11pt'}}>Corazon L. Prado</div>
                </div>
                <div className="mb-1">
                  <div className="font-bold text-red-600" style={{fontSize: '11pt'}}>Ingat Yaman</div>
                  <div className="font-bold text-blue-700" style={{fontSize: '11pt'}}>Fritzie U. Ulpindo</div>
                </div>
                <div>
                  <div className="font-bold text-red-600" style={{fontSize: '11pt'}}>B.P.S.O. Executive Officer</div>
                  <div className="font-bold text-blue-700" style={{fontSize: '11pt'}}>Elmer Z. Pinca</div>
                </div>
              </div>
            </div>

            {/* MAIN CONTENT AREA - 6.1in width */}
            <div className="px-6 py-3 overflow-hidden" style={{width: '6.1in', height: '8.98in', fontSize: '11pt', fontFamily: "'Bookman Old Style', Georgia, serif"}}>
              
              <h1 className="text-center font-bold text-lg mb-12 uppercase tracking-wide" style={{fontFamily: "'Bookman Old Style', Georgia, serif", fontSize: '16pt'}}>CERTIFICATE OF RESIDENCY</h1>

              <p className="mb-10" style={{fontFamily: "'Bookman Old Style', Georgia, serif"}}>To Whom This May Concern:</p>

              <p className="mb-3 text-justify leading-relaxed indent-8" style={{fontFamily: "'Bookman Old Style', Georgia, serif"}}>
                This is to certify that{' '}
                <span className="border-b border-black inline-block min-w-max px-1">
                  {formData.first_name ? `${formData.first_name} ${formData.middle_name || ''} ${formData.last_name || ''}`.trim() : '___________________________'}
                </span>,{' '}
                <span className="border-b border-black inline-block px-1" style={{minWidth: '0.5in'}}>
                  {formData.age || '___'}
                </span> years old,{' '}
                <span className="border-b border-black inline-block px-1" style={{minWidth: '1.5in'}}>
                  {formData.civil_status || '_______________'}
                </span>, is a bonafide resident of{' '}
                <span className="border-b border-black inline-block px-1" style={{minWidth: '2.8in'}}>
                  {formData.address || '_______________________________'}
                </span>{' '}
                Quezon City, this barangay.
              </p>

              <p
                className="mb-3 text-justify leading-relaxed indent-8"
                style={{ fontFamily: "'Bookman Old Style', Georgia, serif" }}
              >
                Further certify that{" "}
                <span className="border-b border-black inline-block min-w-max px-1">
                  {formData.first_name
                    ? `${formData.first_name} ${formData.last_name || ""}`.trim()
                    : "___________________________"}
                </span>{" "}
                is a resident in this barangay for{" "}
                <span className="border-b border-black inline-block px-1" style={{ minWidth: "0.5in" }}>
                  {formData.years_residing || "___"}
                </span>{" "}
                <strong>years/months</strong> now up to present.
              </p>

              <p
                className="mb-3 text-justify leading-relaxed indent-8"
                style={{ fontFamily: "'Bookman Old Style', Georgia, serif" }}
              >
                That of my own personal knowledge <strong>he / she</strong> did not commit any unlawful acts and has
                no derogatory record in our barangay.
              </p>

              <p
                className="mb-4 text-justify leading-relaxed indent-8"
                style={{ fontFamily: "'Bookman Old Style', Georgia, serif" }}
              >
                This certification is being issued upon the request of the above-named applicant for{" "}
                <span className="border-b border-black inline-block px-1" style={{ minWidth: "2.8in" }}>
                  {formData.purpose || "_______________________________"}
                </span>
                .
              </p>

              <p
                className="mb-8 text-justify leading-relaxed indent-8"
                style={{ fontFamily: "'Bookman Old Style', Georgia, serif" }}
              >
                Issued this{" "}
                <span
                  className="border-b border-black inline-block px-1"
                  style={{ minWidth: "0.5in", textAlign: "center" }}
                >
                  ___
                </span>{" "}
                day of{" "}
                <span
                  className="border-b border-black inline-block px-1"
                  style={{ minWidth: "1.5in", textAlign: "center" }}
                >
                  ______________
                </span>
                ,{" "}
                <span
                  className="border-b border-black inline-block px-1"
                  style={{ minWidth: "0.4in", textAlign: "center" }}
                >
                  ___
                </span>{" "}
                in Barangay Kalusugan, Quezon City.
              </p>

              {/* Signature Section */}
              <div className="text-center mt-12">
                <div className="mb-20"></div>
                <div
                  className="border-t-4 border-black mb-2"
                  style={{ width: "3.5in", margin: "0 auto" }}
                ></div>
                <p
                  className="font-bold text-sm uppercase"
                  style={{ fontFamily: "'Bookman Old Style', Georgia, serif" }}
                >
                  HON. ROCKY DELA CRUZ RABANAL
                </p>
                <p
                  className="text-xs font-semibold uppercase"
                  style={{ fontFamily: "'Bookman Old Style', Georgia, serif" }}
                >
                  Punong Barangay
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ACTION BUTTONS */}
      <div className="flex justify-end gap-3 mt-4 px-4 print:hidden">
        <button
          onClick={onBack}
          className="px-4 py-2 border border-gray-400 rounded-md bg-white hover:bg-gray-50"
        >
          Back
        </button>
        <button
          onClick={handlePrint}
          className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700"
        >
          Continue Generate
        </button>
      </div>

      {/* PRINT STYLES */}
      <style>{`
        @media print {
          @page {
            size: 8.5in 11in;
            margin: 0;
          }
          body {
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
            margin: 0;
            padding: 0;
          }
          .print\\:hidden {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
