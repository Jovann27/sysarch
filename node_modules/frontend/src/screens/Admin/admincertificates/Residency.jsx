import React, { useState } from "react";
import { toast } from 'react-toastify';
import kalusugan from '../../../assets/kalusugan.png';
import qc from '../../../assets/qc.png';
import bgp from '../../../assets/bgp.png';

export default function Residency({ formData = {}, onBack, onLogout }) {
  const [baseFontSize, setBaseFontSize] = useState(11);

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
        size: 'A4',
        margins: { top: 50, bottom: 50, left: 50, right: 50 }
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
      const lineHeight = 16;
      let yPosition = 80;

      // Header section
      doc.font('Helvetica-Bold').fontSize(16).text('CERTIFICATE OF RESIDENCY', {
        align: 'center'
      });
      yPosition += 40;

      // Body content
      doc.font('Helvetica-Bold').fontSize(fontSize).text('TO WHOM IT MAY CONCERN:', {
        align: 'left'
      });
      yPosition += lineHeight;

      // Main content
      const applicantName = data.first_name ? `${data.first_name} ${data.middle_name || ''} ${data.last_name || ''}`.trim() : '___________________________';
      const dateOfBirth = formatDate(data.date_of_birth) || 'APRIL 26, 1964';
      const civilStatus = data.civil_status || 'Married';
      const address = data.address || '21-J Broadway St., Barangay Kalusugan, Quezon City';
      const yearsResiding = data.years_residing || '1970';

      const content = `This is to certify that ${applicantName}, born on ${dateOfBirth}, ${civilStatus} is a bonafide resident of ${address} since ${yearsResiding} up to present.

The undersigned has certified that after a reasonable inquiry, I have verified the authenticity of barangay residency showing that the applicant has been residing in the barangay for at least six (6) months prior to the application of this Affidavit of Residency.

This certification is issued upon the request of the above-named person as a supporting document for senior id purpose.`;

      doc.font('Helvetica').fontSize(fontSize).text(content, {
        align: 'justify',
        lineGap: 4
      });
      yPosition += 120;

      // Issuance details
      const currentDate = getCurrentDate();
      doc.font('Helvetica').fontSize(fontSize).text(`Issued this ${getDayOfMonth()} day of ${getMonthYear()} at Barangay Kalusugan, District IV, Quezon City.`, {
        align: 'left'
      });
      yPosition += 40;

      // Signature section
      yPosition += 60;
      doc.moveTo(300, yPosition).lineTo(500, yPosition).stroke();
      yPosition += 20;
      
      doc.font('Helvetica-Bold').fontSize(fontSize).text('HON. ROCKY DC. RABANAL', {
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
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  // Get current date
  const getCurrentDate = () => {
    const date = new Date();
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  // Get day of month
  const getDayOfMonth = () => {
    const date = new Date();
    return date.getDate();
  };

  // Get month and year
  const getMonthYear = () => {
    const date = new Date();
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long' });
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
                  <img src={kalusugan} alt="Left Logo" style={{width: '80%', height: '80%', objectFit: 'contain', opacity: 2}} />
          </div>

          {/* TOP HEADER AREA - 1.58in height */}
          <div className="flex items-center justify-between px-4 mb-4 relative z-10" style={{height: '1.58in', backgroundColor: '#ffffff'}}>
            
            {/* LEFT LOGO - 1.21 x 1.21 inches */}
            <div className="flex-shrink-0 rounded-full flex items-center justify-center" style={{width: '151px', height: '151px'}}>
              <img src={kalusugan} alt="Left Logo" style={{width: '100%', height: '100%', objectFit: 'contain'}} />
            </div>

            {/* CENTER TEXT - 1.12 x 3.14 inches */}
            <div className="text-center px-4" style={{width: '314px', minHeight: '112px'}}>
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

          <hr className="border-t-4 border-gray-800 mb-4 relative z-10" />

          {/* TITLE */}
          <h1 className="text-center font-bold text-lg mb-4 tracking-wide relative z-10" style={{fontSize: `${baseFontSize + 9}px`}}>
            CERTIFICATE OF RESIDENCY
          </h1>

          {/* BODY CONTENT */}
          <div className="leading-relaxed relative z-10 px-20" style={{fontSize: `${baseFontSize + 2}px`, fontFamily: "'Times New Roman', Times, serif"}}>
            
            <p className="font-semibold mb-3">TO WHOM IT MAY CONCERN:</p>

            <p className="text-justify indent-8 mb-5">
              This is to certify that{' '}
              <span className="font-bold uppercase">
                {formData.first_name && `${formData.first_name} ${formData.middle_name || ''} ${formData.last_name || ''}`.trim()}
              </span>, born on{' '}
              <span className="font-bold uppercase underline">{formatDate(formData.date_of_birth) || 'APRIL 26, 1964'}</span>,{' '}
              <span className="font-bold capitalize underline">{formData.civil_status || 'Married'}</span> is a{' '}
              <span className="font-bold">bonafide</span> resident of{' '}
              <span className="font-bold underline">{formData.address || '21-J Broadway St., Barangay Kalusugan, Quezon City'}</span> since{' '}
              <span className="font-bold underline">{formData.years_residing || '1970'}</span> up to present.
            </p>

            <p className="text-justify indent-8 mb-5">
              The undersigned has certified that after a reasonable inquiry, I have verified the authenticity of barangay residency showing that the applicant has been residing in the barangay for at least six (6) months prior to the application of this Affidavit of Residency.
            </p>

            <p className="text-justify indent-8 mb-8">
              This certification is issued upon the request of the above-named person as a supporting document for{' '}
              <span className="font-bold uppercase underline">senior id purpose</span>.
            </p>

            <p className="mb-6">
              Issued this <span className="font-bold underline">{getDayOfMonth()}</span> day of{' '}
              <span className="font-bold underline">{getMonthYear()}</span> at Barangay Kalusugan, District IV, Quezon City.
            </p>

            {/* 2-COLUMN LAYOUT */}
            <div className="grid grid-cols-2 gap-8 mb-6">
              {/* LEFT COLUMN */}
              <div className="space-y-6">
                {/* PHOTO AND THUMBMARK SECTION */}
                <div className="flex">
                  {/* PHOTO SECTION */}
                  <div className="text-center mr-8">
                    <div className="border-2 border-blue-400 w-32 h-32 mb-2 bg-white"></div>
                    <p className="font-semibold" style={{fontSize: `${baseFontSize - 5}px`}}>
                      APPLICANT PHOTO
                    </p>
                  </div>

                  {/* THUMBMARK SECTION */}
                  <div className="text-center">
                    <div className="border-2 border-blue-400 w-32 h-32 mb-2 bg-white"></div>
                    <p className="font-semibold" style={{fontSize: `${baseFontSize - 5}px`}}>
                      APPLICANT THUMBMARK
                    </p>
                  </div>
                </div>

                {/* ISSUANCE DETAILS */}
                <div className="px-1" style={{fontSize: `${baseFontSize + 2}px`}}>
                  <p>Issued At: <strong className="underline">Barangay Kalusugan Hall</strong></p>
                  <p>Issued On: <strong className="underline">{getCurrentDate()}</strong></p>
                  <p>Valid Until: <strong className="underline">{getCurrentDate()} (6 months)</strong></p>
                </div>

                {/* NOTES */}
                <div className="px-1" style={{fontSize: `${baseFontSize - 2}px`}}>
                  <p className="mb-2">• This certification is not valid without Original Barangay Dry Seal, Barangay Chairman Signature / Stamp.</p>
                  <p>• Officials and applicants who will submit false certification or documents shall be held liable for administrative / criminal liabilities.</p>
                </div>
              </div>

              {/* RIGHT COLUMN */}
              <div className="space-y-6">
                {/* SIGNATURE SECTION */}
                <div className="text-center">
                  <div className="border-b-2 border-black w-full h-12 mb-1"></div>
                  <p style={{fontSize: `${baseFontSize - 2}px`}} className="mb-5">Applicant's Signature</p>
                  <div className="border-b-2 border-black w-full h-12 mb-1"></div>
                  <p className="font-bold mt-1" style={{fontSize: `${baseFontSize}px`}}>HON. ROCKY DC. RABANAL</p>
                  <p style={{fontSize: `${baseFontSize - 1}px`}}>Punong Barangay</p>
                </div>

                {/* WATERMARK SEAL */}
                <div className="flex justify-center">
                  <img src={kalusugan} alt="Left Logo" style={{width: '40%', height: '40%', objectFit: 'contain', opacity: 0.3}} />
                </div>

                {/* FOOTER INFO */}
                <div className="text-left" style={{fontSize: '9pt'}}>
                  <div className="space-y-1">
                    <p>Prepared by: <strong className="underline">Analyn Bose</strong></p>
                    <p>Reference Number: <strong className="underline">UC 001-25</strong></p>
                    <p>Document File: <strong className="underline">UC 2025-01</strong></p>
                  </div>
                  <div className="mt-2 text-right">
                    <p className="font-semibold" style={{fontSize: '7pt'}}>Not Valid Without Official Notarial Seal</p>
                  </div>
                </div>
              </div>
            </div>
            </div>


            {/* OFFICIALS DIRECTORY */}
            <div className="border-t-2 border-black pt-3" style={{fontSize: `${baseFontSize - 0.1}px`}}>
              <div className="grid grid-cols-4 gap-3">
                <div>
                  <p className="font-bold text-blue-600">HON.ROCKY DC. RABANAL</p>
                  <p className="text-center"style={{fontSize: `${baseFontSize - 2}px`}}>Punong Barangay</p>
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
          
          

          {/* ACTION BUTTONS */}
          <div className="flex justify-end gap-3 mt-8 relative z-10 print:hidden">
            <button onClick={onBack} className="px-4 py-2 border border-gray-400 rounded-md bg-white hover:bg-gray-50">
              Back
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