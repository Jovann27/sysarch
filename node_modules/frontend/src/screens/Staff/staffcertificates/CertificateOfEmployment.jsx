import React, { useState } from "react";
import { toast } from 'react-toastify';
import kalusugan from '../../../assets/kalusugan.png';
import qc from '../../../assets/qc.png';
import bgp from '../../../assets/bgp.png';

export default function CertificateOfEmployment({ formData = {}, onBack, onLogout }) {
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
    purpose: formData.purpose || 'Certificate of Employment',
    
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
  const [selectedCheckboxes, setSelectedCheckboxes] = useState({
    employment: true, // Auto-select employment checkbox for employment certificate
    pwd: false,
    philhealth: false,
    others: false
  });
  const [baseFontSize, setBaseFontSize] = useState(11);

  const handleCheckboxChange = (id) => {
    setSelectedCheckboxes((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Format date to readable format
  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  // Calculate age from date of birth
  const calculateAge = (dateString) => {
    if (!dateString) return safeFormData.age || '';
    const birthDate = new Date(dateString);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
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
        // Set certificate type for employment certificate
        certificate_type: 'Certificate of Employment',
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
        purpose: safeFormData.purpose || 'Certificate of Employment',
        // Calculate age from date of birth if available
        age: safeFormData.date_of_birth ? calculateAge(safeFormData.date_of_birth) : (safeFormData.age || ''),
      };

      // Generate PDF using backend API directly (no validation required)
      const pdfResponse = await fetch('/api/certificate-of-employment/generate-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(transformedData),
      });

      if (pdfResponse.ok) {
        const blob = await pdfResponse.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `certificate-of-employment-${Date.now()}.pdf`;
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
      console.error('Error generating PDF:', error);
      toast.error('Failed to generate PDF. Please try again.');
    }
  };

  // Get current date
  const getCurrentDate = () => {
    const date = new Date();
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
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

      <div className="flex justify-center p-6">
        <div className="bg-white w-full max-w-4xl shadow-lg p-8 relative" style={{fontFamily: "'Times New Roman', Times, serif"}}>
          
          {/* WATERMARK - BACKGROUND SEAL */}
          <div className="absolute inset-0 flex items-center justify-center opacity-5 pointer-events-none">
            <div className="w-96 h-96 rounded-full border-[20px] border-blue-300 flex items-center justify-center">
              <div className="text-center">
                <div className="text-6xl mb-2">⚕️</div>
              </div>
            </div>
          </div>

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

          <hr className="border-t-2 border-gray-800 mb-4 relative z-10" />

           {/* CERTIFICATION TITLE */}
              <h2 className="text-center font-bold mb-6 underline relative z-10" style={{fontFamily: "'Times New Roman', Times, serif", fontSize: `16pt`, letterSpacing: '2px'}}>
                C  E  R  T  I  F  I  C  A  T  I  O  N
              </h2>

          {/* BODY */}
          <div className="leading-relaxed relative z-10" style={{fontSize: `${baseFontSize}px`, fontFamily: "'Times New Roman', Times, serif"}}>
            
            <p className="font-semibold mb-3 italic" style={{fontSize: `${baseFontSize}px`}}>To Whom It May Concern:</p>

            <p className="text-justify indent-8 mb-3" style={{fontSize: `${baseFontSize}px`}}>
              This is to certify that below name is a bonafide resident of this Barangay and who is personally known to me to be a law – abiding citizen and of good moral character. That of my own personal knowledge, <strong>he / she</strong> has not committed, nor been involved in any kind of unlawful activities in this Barangay.
            </p>

            {/* INFORMATION FIELDS */}
            <div className="space-y-2 mb-4">
              <div className="flex items-baseline gap-3" style={{fontSize: `${baseFontSize}px`}}>
                <span className="font-semibold whitespace-nowrap w-24">Name:</span>
                <div className="flex-1 border-b border-black">
                  <span className="ml-2 font-medium">{safeFormData.full_name || 'N/A'}</span>
                </div>
              </div>
              <div className="flex items-baseline gap-3" style={{fontSize: `${baseFontSize}px`}}>
                <span className="font-semibold whitespace-nowrap w-24">Birthday/Age:</span>
                <div className="flex-1 border-b border-black">
                  <span className="ml-2 font-medium">
                    {safeFormData.date_of_birth ? `${formatDate(safeFormData.date_of_birth)} / ${calculateAge(safeFormData.date_of_birth)} years old` : 'N/A'}
                  </span>
                </div>
              </div>
              <div className="flex items-baseline gap-3" style={{fontSize: `${baseFontSize}px`}}>
                <span className="font-semibold whitespace-nowrap w-24">Civil Status:</span>
                <div className="flex-1 border-b border-black">
                  <span className="ml-2 font-medium">{safeFormData.civil_status || 'N/A'}</span>
                </div>
              </div>
              <div className="flex items-baseline gap-3" style={{fontSize: `${baseFontSize}px`}}>
                <span className="font-semibold whitespace-nowrap w-24">Address:</span>
                <div className="flex-1 border-b border-black">
                  <span className="ml-2 font-medium">{safeFormData.address || 'N/A'}</span>
                </div>
              </div>
            </div>

            <p style={{fontSize: `${baseFontSize - 1}px`, marginBottom: '12px'}}>This certification is being issued upon the request of the above – named applicant for:</p>

            {/* CHECKBOXES */}
            <div className="space-y-2 mb-4" style={{fontSize: `${baseFontSize - 2}px`}}>
              <div className="flex items-center gap-2">
                <input 
                  type="checkbox" 
                  id="employment"
                  checked={selectedCheckboxes.employment || false}
                  onChange={() => handleCheckboxChange("employment")}
                  className="w-4 h-4 flex-shrink-0 print:appearance-auto"
                />
                <label htmlFor="employment" className="cursor-pointer">
                  <strong>EMPLOYMENT</strong> ( <i>Local / Abroad</i> )
                </label>
              </div>
              <div className="flex items-center gap-2">
                <input 
                  type="checkbox" 
                  id="pwd"
                  checked={selectedCheckboxes.pwd || false}
                  onChange={() => handleCheckboxChange("pwd")}
                  className="w-4 h-4 flex-shrink-0 print:appearance-auto"
                />
                <label htmlFor="pwd" className="cursor-pointer">
                  Application for ( <strong>NEW / RENEWAL</strong> ) of <strong>PWD ID / SENIOR CITIZEN ID / SOLO PARENT ID</strong>
                </label>
              </div>
              <div className="flex items-center gap-2">
                <input 
                  type="checkbox" 
                  id="philhealth"
                  checked={selectedCheckboxes.philhealth || false}
                  onChange={() => handleCheckboxChange("philhealth")}
                  className="w-4 h-4 flex-shrink-0 print:appearance-auto"
                />
                <label htmlFor="philhealth" className="cursor-pointer">
                  <strong>PHILHEALTH / OPEN BANK ACCOUNT / POSTAL ID / T.I.N.</strong>
                </label>
              </div>
              <div className="flex items-start gap-2">
                <input 
                  type="checkbox" 
                  id="others"
                  checked={selectedCheckboxes.others || false}
                  onChange={() => handleCheckboxChange("others")}
                  className="w-4 h-4 flex-shrink-0 mt-0.5 print:appearance-auto"
                />
                <label htmlFor="others" className="cursor-pointer flex-1">
                  <strong>OTHERS:</strong> 
                  <span className="inline-block border-b border-black flex-1 ml-2"></span>
                </label>
              </div>
            </div>

            <div className="border-b border-black mb-4"></div>

            {/* DATE ISSUED SECTION */}
            <div className="space-y-2 mb-3" style={{fontSize: `${baseFontSize - 2}px`}}>
              <div className="flex items-baseline gap-3">
                <span className="font-semibold whitespace-nowrap w-20">Date Issued:</span>
                <div className="flex-1 border-b border-black">
                  <span className="ml-2 font-medium">{getCurrentDate()}</span>
                </div>
              </div>
              <div className="flex items-baseline gap-3">
                <span className="font-semibold whitespace-nowrap w-20">Place Issued:</span>
                <div className="flex-1 border-b border-black flex items-center">
                  <span className="font-semibold pl-1" style={{fontSize: `${baseFontSize - 3}px`}}>Barangay Kalusugan, Quezon City</span>
                </div>
              </div>
            </div>

            {/* SIGNATURE SECTION */}
            <div className="grid grid-cols-2 gap-6 mb-2" style={{fontSize: `${baseFontSize - 2}px`}}>
              <div>
                <p className="font-bold italic mb-12">
                  Signed FOR and BY the approval of P/B ROCKY DELA CRUZ RABANAL<br/>
                  <span style={{fontSize: `${baseFontSize - 4}px`}} className="not-italic">(In case the Punong Barangay is unavailable)</span>
                </p>
                
                <div className="flex items-baseline gap-2 mb-1">
                  <span className="font-bold">HON.</span>
                  <div className="flex-1 border-b border-black"></div>
                </div>
                <p className="font-semibold" style={{fontSize: `${baseFontSize - 3}px`}}>Kagawad, Officer-On-Duty</p>

                <p style={{fontSize: `${baseFontSize - 4}px`, marginTop: '12px', marginBottom: '8px'}}>(Applicant Right Thumb Mark)</p>
                <div className="border-2 border-black w-20 h-24 mb-3"></div>

                <div className="flex items-baseline gap-2 mb-2">
                  <span className="font-semibold" style={{fontSize: `${baseFontSize - 3}px`}}>Received by:</span>
                  <div className="flex-1 border-b border-black"></div>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="font-semibold" style={{fontSize: `${baseFontSize - 3}px`}}>Date:</span>
                  <div className="flex-1 border-b border-black"></div>
                </div>
              </div>

              <div className="text-center relative">
                <div style={{height: '110px'}}></div>
                <div className="border-b-2 border-black pb-2 font-bold uppercase mb-0">
                  {/* Empty space for signature */}
                </div>
                <p className="font-bold uppercase" style={{fontSize: `${baseFontSize - 2}px`}}>HON. ROCKY DC. RABANAL</p>
                <p className="font-semibold" style={{fontSize: `${baseFontSize - 3}px`}}>Punong Barangay</p>

                {/* IMAGE PLACEHOLDER - Inside right column */}
                <div className="flex justify-center mt-4">
                    <div className="text-center">
                    <img src={kalusugan} alt="Left Logo" style={{width: '100%', height: '100%', objectFit: 'contain', opacity: 0.3,}} />
                  </div>
                </div>
              </div>
            </div>

            {/* OFFICIALS DIRECTORY */}
            <div className="border-t-2 border-black pt-3" style={{fontSize: `${baseFontSize - 3}px`}}>
              <div className="grid grid-cols-4 gap-3">
                <div>
                  <p className="font-bold text-blue-600 uppercase">HON. ROCKY DC. RABANAL</p>
                  <p style={{fontSize: `${baseFontSize - 2}px`}}>Punong Barangay</p>
                </div>
                <div>
                  <p className="font-bold text-blue-600">Kgd. Roderick M. Hara</p>
                  <p style={{fontSize: `${baseFontSize - 2}px`}}>Committee On Livelihood Cooperative, Industry, And Senior Citizens Affairs</p>
                </div>
                <div>
                  <p className="font-bold text-blue-600">Kgd. Christopher C. Serrano</p>
                  <p style={{fontSize: `${baseFontSize - 2}px`}}>Committee On Drug Abuse, Peace And Order, Public Welfare And Safety</p>
                </div>
                <div>
                  <p className="font-bold text-blue-600">Kgd. Margaret Lyra Maruzzo</p>
                  <p style={{fontSize: `${baseFontSize - 2}px`}}>Committee on Health, Education, Gender and Development, And Family Affairs</p>
                </div>

                <div>
                  <p className="font-bold text-blue-600">Kgd. Ferdison D. Barbon</p>
                  <p style={{fontSize: `${baseFontSize - 2}px`}}>Committee On Ethics and Good Government, Human Rights Advocacy And Justice</p>
                </div>
                <div>
                  <p className="font-bold text-blue-600">Kgd. Elissa R. Payumo</p>
                  <p style={{fontSize: `${baseFontSize - 2}px`}}>Committee On Infrastructure, Urban Poor, Public Service, Transportation, And Communication</p>
                </div>
                <div>
                  <p className="font-bold text-blue-600">Kgd. Robin C. Porlaje</p>
                  <p style={{fontSize: `${baseFontSize - 2}px`}}>Committee On Appropriations, Budget Finance, Ways And Means</p>
                </div>
                <div>
                  <p className="font-bold text-blue-600">Kgd. Reynaldo SJ. Seva</p>
                  <p style={{fontSize: `${baseFontSize - 2}px`}}>Committee On Sanitation And Beautification, Waste Management, And Environmental</p>
                </div>

                <div>
                  <p className="font-bold text-blue-600">Corazon L. Prado</p>
                  <p style={{fontSize: `${baseFontSize - 2}px`}}>Secretary</p>
                </div>
                <div>
                  <p className="font-bold text-blue-600">Fritzie F. Ulpindo</p>
                  <p style={{fontSize: `${baseFontSize - 2}px`}}>Treasurer</p>
                </div>
                <div>
                  <p className="font-bold text-blue-600">Elmer Z. Pinca</p>
                  <p style={{fontSize: `${baseFontSize - 2}px`}}>BPSO Ex-O</p>
                </div>
                <div>
                  <p className="font-bold text-blue-600">John Vincent D. Aliado</p>
                  <p style={{fontSize: `${baseFontSize - 2}px`}}>SK Chairman</p>
                </div>
              </div>
            </div>
          </div>

            {/* ACTION BUTTONS */}
          <div className="flex justify-end gap-3 mt-8 relative z-10 print:hidden">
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
            size: A4;
            margin: 0.5cm;
          }
          body {
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
        }
      `}</style>
    </div>
  );
}
