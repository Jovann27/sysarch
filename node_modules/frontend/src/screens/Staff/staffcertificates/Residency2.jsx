import React from "react";
import { toast } from 'react-toastify';
import kalusugan from '../../../assets/kalusugan.png';
import qc from '../../../assets/qc.png';
import bgp from '../../../assets/bgp.png';

export default function Residency2({ formData = {}, onBack, onLogout }) {
  // Ensure formData has all required fields with defaults
  const safeFormData = {
    // Name components
    first_name: formData.first_name || '',
    middle_name: formData.middle_name || '',
    last_name: formData.last_name || '',
    suffix: formData.suffix || '',
    full_name: formData.full_name || '',
    
    // Address
    address: formData.address || '',
    
    // Personal information
    age: formData.age || '',
    civil_status: formData.civil_status || '',
    date_of_birth: formData.date_of_birth || '',
    gender: formData.gender || '',
    occupation: formData.occupation || '',
    citizenship: formData.citizenship || '',
    religion: formData.religion || '',
    
    // Certificate specific
    certificate_type: formData.certificate_type || 'Clearance',
    purpose: formData.purpose || 'Certificate of Residency',
    
    // Boolean fields
    pwd: formData.pwd || false,
    tenant: formData.tenant || false,
    living_with_relative: formData.living_with_relative || false,
    registered_voter: formData.registered_voter || false,
    house_owner: formData.house_owner || false,
    kasambahay: formData.kasambahay || false,
    
    // Additional fields
    business_name: formData.business_name || '',
    business_address: formData.business_address || '',
    business_type: formData.business_type || '',
    business_owner: formData.business_owner || '',
    employer_name: formData.employer_name || '',
    employer_address: formData.employer_address || '',
    household_head: formData.household_head || '',
    household_members: formData.household_members || '',
    years_residing: formData.years_residing || '',
    educational_attainment: formData.educational_attainment || '',
    employment_status: formData.employment_status || '',
    
    // Contact and identification
    contact_no: formData.contact_no || '',
    place_of_birth: formData.place_of_birth || '',
    province: formData.province || 'Quezon City',
    
    // Metadata
    record_id: formData.record_id || '',
    record_type: formData.record_type || '',
    source_system: formData.source_system || 'dashboard_selection'
  };

  // Format date to readable format
  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  const handlePrint = async () => {
    try {
      // Use safeFormData which already has the properly formatted data
      const transformedData = {
        ...safeFormData,
        // Transform boolean fields to match API schema
        pwd: safeFormData.pwd === true || safeFormData.pwd === 'yes' || safeFormData.pwd === 'true',
        tenant: safeFormData.tenant === true || safeFormData.tenant === 'yes' || safeFormData.tenant === 'true',
        living_with_relative: safeFormData.living_with_relative === true || safeFormData.living_with_relative === 'yes' || safeFormData.living_with_relative === 'true',
        registered_voter: safeFormData.registered_voter === true || safeFormData.registered_voter === 'yes' || safeFormData.registered_voter === 'true',
        house_owner: safeFormData.house_owner === true || safeFormData.house_owner === 'yes' || safeFormData.house_owner === 'true',
        kasambahay: safeFormData.kasambahay === true || safeFormData.kasambahay === 'yes' || safeFormData.kasambahay === 'true',
        // Transform gender to match schema
        gender: safeFormData.gender ? safeFormData.gender.charAt(0).toUpperCase() + safeFormData.gender.slice(1) : undefined,
        // Transform civil status
        civil_status: safeFormData.civil_status ? safeFormData.civil_status.charAt(0).toUpperCase() + safeFormData.civil_status.slice(1) : undefined,
        // Set certificate type for residency certificate
        certificate_type: 'Certificate of Residency',
        // Transform residency length to match schema
        residency_length: safeFormData.years_residing === 'less_than_1' ? 'Less than 1 year' :
                         safeFormData.years_residing === '1-5' ? '1-5 years' :
                         safeFormData.years_residing === '6-10' ? '6-10 years' :
                         safeFormData.years_residing === '11-20' ? 'More than 10 years' :
                         safeFormData.years_residing === 'more_than_20' ? 'More than 10 years' :
                         safeFormData.years_residing === 'since_birth' ? 'More than 10 years' :
                         safeFormData.years_residing || undefined,
        // Transform employment status to match schema
        employment_status: safeFormData.employment_status === 'employed' ? 'Employed' :
                          safeFormData.employment_status === 'unemployed' ? 'Unemployed' :
                          safeFormData.employment_status === 'self-employed' ? 'Self-Employed' :
                          safeFormData.employment_status === 'student' ? 'Student' :
                          safeFormData.employment_status === 'retired' ? 'Retired' :
                          safeFormData.employment_status || undefined,
        // Transform educational attainment to match schema
        educational_attainment: safeFormData.educational_attainment === 'elementary' ? 'Elementary' :
                               safeFormData.educational_attainment === 'high_school' ? 'High School' :
                               safeFormData.educational_attainment === 'college' ? 'College' :
                               safeFormData.educational_attainment === 'vocational' ? 'Vocational' :
                               safeFormData.educational_attainment === 'post_graduate' ? 'Postgraduate' :
                               safeFormData.educational_attainment || undefined,
        // Ensure required fields are present
        citizenship: safeFormData.citizenship || 'Filipino',
        religion: safeFormData.religion || 'Catholic',
        contact_no: safeFormData.contact_no || '',
        province: safeFormData.province || 'Quezon City',
        purpose: safeFormData.purpose || 'Certificate of Residency',
        // Calculate age from date of birth if available
        age: safeFormData.date_of_birth ? Math.floor((new Date() - new Date(safeFormData.date_of_birth)) / (365.25 * 24 * 60 * 60 * 1000)) : (safeFormData.age || ''),
      };

      // Generate PDF using backend API directly (no validation required)
      generatePDF(transformedData);
    } catch (error) {
      console.error('Error generating certificate:', error);
      // Continue with PDF generation even if there's an error
      generatePDF({
        ...safeFormData,
        certificate_type: 'Certificate of Residency',
        purpose: safeFormData.purpose || 'Certificate of Residency',
        citizenship: 'Filipino',
        religion: 'Catholic',
        contact_no: '',
        province: 'Quezon City',
        age: safeFormData.age || '',
      });
    }
  };

  // Function to generate PDF using backend API
  const generatePDF = async (data) => {
    try {
      // Call the backend residency PDF generation endpoint
      const response = await fetch('/api/residency/generate-pdf', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      // Get the PDF blob from the response
      const pdfBlob = await response.blob();
      
      // Create a download link for the PDF
      const url = window.URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `residency-certificate-${Date.now()}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast.success('PDF generated successfully');
      
      // Redirect back to dashboard after successful generation
      setTimeout(() => {
        onBack();
      }, 1000);

    } catch (error) {
      console.error('PDF generation error:', error);
      toast.error('Failed to generate PDF. Please try again.');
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
          Back to Dashboard
        </button>
        <button
          onClick={handlePrint}
          className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700"
        >
          Generate PDF Certificate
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
