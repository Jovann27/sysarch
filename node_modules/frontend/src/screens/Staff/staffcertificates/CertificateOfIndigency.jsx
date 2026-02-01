import React, { useState, useEffect } from "react";
import { toast } from 'react-toastify';
import kalusugan from '../../../assets/kalusugan.png';
import qc from '../../../assets/qc.png';
import bgp from '../../../assets/bgp.png';

export default function CertificateOfIndigency({ formData = {}, onBack, onLogout }) {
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
    purpose: formData.purpose || 'Certificate of Indigency',
    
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
  const [baseFontSize, setBaseFontSize] = useState(11);
  const [officials, setOfficials] = useState({});

  // Fetch officials data
  useEffect(() => {
    const fetchOfficials = async () => {
      try {
        const response = await fetch('/api/officials');
        if (response.ok) {
          const data = await response.json();
          const officialsMap = {};
          data.data.forEach(official => {
            officialsMap[official.position_order] = official;
          });
          setOfficials(officialsMap);
        }
      } catch (error) {
        console.error('Error fetching officials:', error);
      }
    };

    fetchOfficials();
  }, []);


  const handlePrint = async () => {
    try {
      // Transform form data to match API schema - include all required fields for PDF generation
      const transformedData = {
        // Required fields for backend validation
        first_name: formData.first_name || 'John',
        last_name: formData.last_name || 'Doe',
        middle_name: formData.middle_name || '',
        suffix: formData.suffix || '',
        age: formData.age || 25,
        gender: formData.gender || 'Male',
        religion: formData.religion || 'Catholic',
        civil_status: formData.civil_status || 'Single',
        address: formData.address || 'Sample Address',
        occupation: formData.occupation || 'Employed',
        date_of_birth: formData.date_of_birth || new Date().toISOString().split('T')[0],
        place_of_birth: formData.place_of_birth || 'Quezon City',
        citizenship: formData.citizenship || 'Filipino',
        employment_status: formData.employment_status || 'Employed',
        contact_no: formData.contact_no || '+63-999-999-9999',
        province: formData.province || 'Quezon City',
        educational_attainment: formData.educational_attainment || 'High School',
        
        // Certificate specific fields
        certificate_type: 'Certificate of Indigency',
        purpose: formData.purpose || 'Certificate of Indigency',
        
        // Boolean fields with proper defaults
        pwd: formData.pwd === 'yes' || false,
        tenant: formData.is_tenant === 'yes' || false,
        house_owner_name: formData.is_tenant === 'yes' ? (formData.house_owner_name || 'Sample Owner') : '',
        living_with_relative: formData.living_with_relative === 'yes' || false,
        relative_name: formData.living_with_relative === 'yes' ? (formData.relative_name || 'Sample Relative') : '',
        relative_relationship: formData.living_with_relative === 'yes' ? (formData.relative_relationship || 'Relative') : '',
        residency_length: formData.years_residing || 'More than 10 years',
        registered_voter: formData.registered_voter === 'yes' || false,
        house_owner: formData.house_owner === 'yes' || false,
        kasambahay: formData.is_kasambahay === 'yes' || false,
      };

      // Generate PDF using backend API directly (no validation required)
      generatePDF(transformedData);
      
    } catch (error) {
      console.error('Error generating certificate:', error);
      toast.error('Failed to generate certificate. Please try again.');
    }
  };

  // Function to generate PDF using backend API
  const generatePDF = async (data) => {
    try {
      // Generate PDF using backend API that uses pdfkit
      const pdfResponse = await fetch('/api/certificate-of-indigency/generate-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

        if (pdfResponse.ok) {
          const blob = await pdfResponse.blob();
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `certificate-of-indigency-${Date.now()}.pdf`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          window.URL.revokeObjectURL(url);
          toast.success('PDF generated successfully');
          
          // Redirect back to dashboard after successful generation
          setTimeout(() => {
            onBack();
          }, 1000);
        } else {
          toast.error('Failed to generate PDF');
        }
    } catch (error) {
      console.error('PDF generation error:', error);
      toast.error('Failed to generate PDF');
    }
  };

  // Format date to readable format
  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  // Get current date
  const getCurrentDate = () => {
    const date = new Date();
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  // Helper function for font sizes
  const getFontSize = (relativeSize = 0) => {
    return `${baseFontSize + relativeSize}px`;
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
                <div className="flex items-center gap-2">
                  <label className="text-sm font-medium text-gray-700">Font Size:</label>
                  <select 
                    value={baseFontSize} 
                    onChange={(e) => setBaseFontSize(Number(e.target.value))}
                    className="px-3 py-1 border border-gray-300 rounded-md text-sm"
                  >
                    <option value={9}>Small (9pt)</option>
                    <option value={11}>Normal (11pt)</option>
                    <option value={13}>Large (13pt)</option>
                    <option value={15}>Extra Large (15pt)</option>
                  </select>
                </div>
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
        <div className="bg-white shadow-lg relative" style={{width: '8.5in', height: '11in', fontFamily: "'Times New Roman', Times, serif"}}>
          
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
            <div className="flex-shrink-0 rounded-lg flex items-center justify-center" style={{width: '181px', height: '150px'}}>
              <img src={bgp} alt="Middle Logo" style={{width: '100%', height: '100%', objectFit: 'contain'}} />
            </div>

            {/* RIGHT LOGO - 0.96 x 1.13 inches */}
            <div className="flex-shrink-0 rounded-lg flex items-center justify-center" style={{width: '181px', height: '180px'}}>
              <img src={qc} alt="Right Logo" style={{width: '100%', height: '100%', objectFit: 'contain'}} />
            </div>
          </div>

          {/* MAIN LAYOUT - LEFT SIDEBAR + RIGHT CONTENT */}
          <div className="absolute" style={{top: '1.57in', left: 0, width: '8.5in', height: '8.98in', display: 'flex'}}>
            
            {/* LEFT SIDEBAR - 2.4in width */}
            <div className="border-r-2 border-black p-2 text-center overflow-hidden" style={{width: '2.4in', height: '8.98in', fontFamily: "'Times New Roman', Times, serif"}}>
              
              <div className="mb-1 py-1">
                <div className="font-bold text-blue-900 uppercase tracking-widest" style={{fontSize: getFontSize(0), lineHeight: '1.3'}}>BARANGAY KALUSUGAN</div>
              </div>

              <div className="mb-1" style={{height: '0.15in'}}></div>

              <div className="mb-3">
                <div className="font-bold text-blue-600" style={{fontSize: getFontSize(1)}}>Hon. Rocky DC. Rabanal</div>
                <div className="text-red-600 font-semibold" style={{fontSize: getFontSize(-1)}}>Punong Barangay</div>
              </div>

              <div className="mb-4">
                <div className="font-bold text-red-600" style={{fontSize: getFontSize(1)}}>Kagawad</div>
              </div>

              {/* Committee Members */}
              <div style={{lineHeight: '1.4', marginBottom: '0.05in'}}>
                <div className="mb-3">
                  <div className="font-bold text-blue-700" style={{fontSize: getFontSize(1)}}>Roderick M. Hara</div>
                  <div className="font-bold text-gray-700" style={{fontSize: getFontSize(-5)}}>COMMITTEE ON LIVELIHOOD COOPERATIVE, INDUSTRY, AND SENIOR CITIZENS AFFAIRS</div>
                </div>
                <div className="mb-3">
                  <div className="font-bold text-blue-700" style={{fontSize: getFontSize(1)}}>Christopher C. Serrano</div>
                  <div className="font-bold text-gray-700" style={{fontSize: getFontSize(-5)}}>COMMITTEE ON DRUG ABUSE, PEACE AND ORDER, PUBLIC WELFARE AND SAFETY</div>
                </div>
                <div className="mb-3">
                  <div className="font-bold text-blue-700" style={{fontSize: getFontSize(1)}}>Margaret Lyra Maruzzo</div>
                  <div className="font-bold text-gray-700" style={{fontSize: getFontSize(-5)}}>COMMITTEE ON HEALTH, EDUCATION, GENDER AND DEVELOPMENT, AND FAMILY AFFAIRS</div>
                </div>
                <div className="mb-3">
                  <div className="font-bold text-blue-700" style={{fontSize: getFontSize(1)}}>Ferdison D. Barbon</div>
                  <div className="font-bold text-gray-700" style={{fontSize: getFontSize(-5)}}>COMMITTEE ON ETHICS AND GOOD GOVERNMENT, HUMAN RIGHTS ADVOCACY AND JUSTICE</div>
                </div>
                <div className="mb-3">
                  <div className="font-bold text-blue-700" style={{fontSize: getFontSize(1)}}>Elissa R. Payumo</div>
                  <div className="font-bold text-gray-700" style={{fontSize: getFontSize(-5)}}>COMMITTEE ON INFRASTRUCTURE, URBAN POOR, PUBLIC SERVICE, TRANSPORTATION, AND COMMUNICATION</div>
                </div>
                <div className="mb-3">
                  <div className="font-bold text-blue-700" style={{fontSize: getFontSize(1)}}>Robin C. Porlaje</div>
                  <div className="font-boldtext-gray-700" style={{fontSize: getFontSize(-5)}}>COMMITTEE ON APPROPRIATIONS, BUDGET, FINANCE, WAYS AND MEANS</div>
                </div>
                <div className="mb-3">
                  <div className="font-bold text-blue-700" style={{fontSize: getFontSize(1)}}>Reynaldo SJ. Seva</div>
                  <div className="font-boldtext-gray-700" style={{fontSize: getFontSize(-5)}}>COMMITTEE ON SANITATION AND BEAUTIFICATION, WASTE MANAGEMENT, AND ENVIRONMENTAL PROTECTION</div>
                </div>
              </div>

              {/* Other Officials */}
              <div style={{lineHeight: '1.4', marginTop: '0.1in'}}>
                <div className="mb-1">
                  <div className="font-bold text-red-600" style={{fontSize: getFontSize(-2)}}>SK Chairman</div>
                  <div className="font-bold text-blue-700" style={{fontSize: getFontSize(0)}}>John Vincent D. Abaño</div>
                </div>
                <div className="mb-1">
                  <div className="font-bold text-red-600" style={{fontSize: getFontSize(-2)}}>Kalihim</div>
                  <div className="font-bold text-blue-700" style={{fontSize: getFontSize(0)}}>Corazon L. Prado</div>
                </div>
                <div className="mb-1">
                  <div className="font-bold text-red-600" style={{fontSize: getFontSize(-2)}}>Ingat Yaman</div>
                  <div className="font-bold text-blue-700" style={{fontSize: getFontSize(0)}}>Fritzie U. Ulpindo</div>
                </div>
                <div>
                  <div className="font-bold text-red-600" style={{fontSize: getFontSize(-2)}}>B.P.S.O. Executive Officer</div>
                  <div className="font-bold text-blue-700" style={{fontSize: getFontSize(0)}}>Elmer Z. Pinca</div>
                </div>
              </div>
            </div>

            {/* RIGHT CONTENT AREA - 6.1in width */}
            <div className="px-6 py-3 overflow-hidden" style={{width: '6.1in', height: '8.98in', fontFamily: "'Times New Roman', Times, serif"}}>
              
              {/* TITLE */}
              <h1 className="text-center font-bold mb-15 tracking-wide" style={{fontSize: getFontSize(5)}}>
                CERTIFICATE OF INDIGENCY
              </h1>

              {/* BODY CONTENT */}
              <div className="leading-relaxed" style={{fontSize: getFontSize(1)}}>
                
                <p className="text-center mb-7">
                  This is to certify that below name is a resident of this Barangay.
                </p>

                {/* INFORMATION FIELDS */}
                <div className="space-y-1 mb-4">
                  <div className="flex items-baseline gap-2">
                    <span className="font-semibold whitespace-nowrap min-w-[90px]">Name:</span>
                    <div className="flex-1 border-b border-black pb-0.5">
                      <span>
                        {formData.first_name && `${formData.first_name} ${formData.middle_name || ''} ${formData.last_name || ''} ${formData.suffix || ''}`.trim()}
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex items-baseline gap-2">
                    <span className="font-semibold whitespace-nowrap min-w-[90px]">Birthday/Age:</span>
                    <div className="flex-1 border-b border-black pb-0.5">
                      <span>
                        {formData.date_of_birth && `${formatDate(formData.date_of_birth)} / ${formData.age || ''}`}
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex items-baseline gap-2">
                    <span className="font-semibold whitespace-nowrap min-w-[90px]">Civil Status:</span>
                    <div className="flex-1 border-b border-black pb-0.5">
                      <span className="capitalize">{formData.civil_status || ''}</span>
                    </div>
                  </div>
                  
                  <div className="flex items-baseline gap-2">
                    <span className="font-semibold whitespace-nowrap min-w-[90px]">Address:</span>
                    <div className="flex-1 border-b border-black pb-0.5">
                      <span>{formData.address || ''}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-baseline gap-2 mb-4">
                  <span className="font-semibold whitespace-nowrap min-w-[90px]">Purpose:</span>
                  <div className="flex-1 border-b border-black pb-0.5">
                    <span>{formData.purpose || ''}</span>
                  </div>
                </div>

                <p className="text-justify indent-8 mb-4">
                  Further certify that the above-named applicant<strong>has low/no income</strong>  and belongs to one of the many indigent families in our barangay.
                </p>

                {/* DATE AND PLACE */}
                <div className="space-y-1 mb-6">
                  <div className="flex items-baseline gap-2">
                    <span className="font-semibold whitespace-nowrap min-w-[90px]">Date Issued:</span>
                    <div className="flex-1 border-b border-black pb-0.5">
                      <span>{getCurrentDate()}</span>
                    </div>
                  </div>
                  
                  <div className="flex items-baseline gap-2">
                    <span className="font-semibold whitespace-nowrap min-w-[90px]">Place Issued:</span>
                    <div className="flex-1 border-b border-black pb-0.5">
                      <span className="font-semibold">Barangay Kalusugan, Quezon City</span>
                    </div>
                  </div>
                </div>

                {/* SIGNATURE SECTION */}
                <div className="mt-12 flex justify-center">
                  <div className="text-center">
                    <div className="mb-16"></div>
                    {/* Underline for signature */}
                    <div className="border-t-2 border-black w-80 mx-auto mb-2"></div>
                    <p className="font-bold" style={{fontSize: getFontSize(1)}}>
                      {officials[1]?.name || 'HON. ROCKY DELA CRUZ RABANAL'}
                    </p>
                    <p style={{fontSize: getFontSize(-1)}}>Punong Barangay</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* FOOTER STRIP */}
          <div className="absolute bottom-0 left-0 right-0 border-t-4 border-blue-600 bg-gradient-to-r from-blue-600 to-blue-700 h-3"></div>

          {/* ACTION BUTTONS */}
          <div className="absolute bottom-4 right-4 flex justify-end gap-3 print:hidden">
            <button onClick={onBack} className="px-4 py-2 border border-gray-400 rounded-md bg-white hover:bg-gray-50">
              Back to Dashboard
            </button>
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700"
            >
              Generate PDF Certificate
            </button>
          </div>
        </div>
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