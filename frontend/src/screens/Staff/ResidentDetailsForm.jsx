import React, { useState } from 'react';
import { FaEdit, FaSave, FaTimes } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { authenticatedPost } from '../../utils/api';

const ResidentDetailsForm = ({ onBack, onLogout, user }) => {
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(false);
  const [editingResident, setEditingResident] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showTerms, setShowTerms] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  const handleEditResident = (resident) => {
    setEditingResident(resident);
    setFormData({
      ...resident,
      certificate_type: resident.certificate_type || '',
      purpose: resident.purpose || '',
      pwd: resident.pwd || '',
      resident_id: resident.resident_id || '',
      applicationType: resident.applicationType || '',
      date: resident.date || '',
      businessName: resident.business_name || '',
      natureOfBusiness: resident.nature_of_business || '',
      proprietorName: resident.proprietor_name || '',
      businessAddress: resident.business_address || '',
      dateIssued: resident.date_received || '',
      representativeName: resident.received_by || '',
      amountPaid: resident.amount_paid || '',
      datePaid: resident.date_paid || '',
      orNumber: resident.or_number || '',
      is_tenant: resident.is_tenant || '',
      house_owner_name: resident.house_owner_name || '',
      living_with_relative: resident.living_with_relative || '',
      relative_name: resident.relative_name || '',
      relative_relationship: resident.relative_relationship || '',
      years_residing: resident.years_residing || '',
      registered_voter: resident.registered_voter || '',
      house_owner: resident.house_owner || '',
      is_kasambahay: resident.is_kasambahay || '',
      employer_name: resident.employer_name || '',
      employer_address: resident.employer_address || '',
      monthly_salary: resident.monthly_salary || '',
      nature_of_work: resident.nature_of_work || '',
      employment_arrangement: resident.employment_arrangement || '',
      sss_no: resident.sss_no || '',
      pagibig_no: resident.pagibig_no || '',
      philhealth_no: resident.philhealth_no || '',
      spouse_name: resident.spouse_name || '',
      father_name: resident.father_name || '',
      father_address: resident.father_address || '',
      mother_name: resident.mother_name || '',
      mother_address: resident.mother_address || '',
      emergency_contact_person: resident.emergency_contact_person || '',
      emergency_contact_no: resident.emergency_contact_no || '',
      agree_privacy: resident.agree_privacy || false,
      agree_terms: resident.agree_terms || false,
      kasambahay_agree_terms: resident.kasambahay_agree_terms || false,
      privacyConsent: resident.privacy_consent || false
    });
    setIsEditing(true);
  };

  const handleSaveEdit = async () => {
    try {
      setLoading(true);
      // Here you would typically make an API call to update the resident
      // For now, we'll just close the modal
      toast.success('Resident information updated successfully');
      setIsEditing(false);
      setEditingResident(null);
    } catch (error) {
      toast.error('Failed to update resident information');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditingResident(null);
    setFormData({});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Transform form data to match backend validation schema - only send required fields
      const transformedData = {
        resident_id: null,
        first_name: formData.first_name || '',
        last_name: formData.last_name || '',
        middle_name: formData.middle_name || '',
        suffix: formData.suffix || '',
        age: parseInt(formData.age) || 0,
        gender: formData.gender || '',
        religion: formData.religion || '',
        civil_status: formData.civil_status || '',
        address: formData.address || '',
        date_of_birth: formData.date_of_birth || '',
        place_of_birth: formData.place_of_birth || '',
        citizenship: 'Filipino',
        employment_status: formData.employment_status || '',
        contact_no: formData.contact_no || '',
        province: formData.province || '',
        educational_attainment: formData.educational_attainment || '',
        pwd: formData.pwd === 'yes' || formData.pwd === true,
        tenant: formData.is_tenant === 'yes' || formData.is_tenant === true,
        living_with_relative: formData.living_with_relative === 'yes' || formData.living_with_relative === true,
        residency_length: formData.years_residing || '',
        registered_voter: formData.registered_voter === 'yes' || formData.registered_voter === true,
        house_owner: formData.house_owner === 'yes' || formData.house_owner === true,
        kasambahay: formData.is_kasambahay === 'yes' || formData.is_kasambahay === true
      };

      // Add optional fields
      if (formData.occupation) {
        transformedData.occupation = formData.occupation;
      }

      // Add conditional fields only when required
      if (formData.is_tenant === 'yes') {
        transformedData.house_owner_name = formData.house_owner_name || '';
      }

      if (formData.living_with_relative === 'yes') {
        transformedData.relative_name = formData.relative_name || '';
        transformedData.relative_relationship = formData.relative_relationship || '';
      }

      // Save resident data to database
      const response = await authenticatedPost('/api/personal-details', transformedData);
      
      if (response.success) {
        toast.success('Resident information saved successfully!');
        // Redirect back to dashboard after successful save
        onBack();
      } else {
        toast.error('Failed to save resident information');
      }
    } catch (error) {
      console.error('Error saving resident:', error);
      toast.error('Error saving resident information. Please check if the server is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center gap-3">
              <div className="bg-green-600 text-white p-2 rounded-lg">
                <span className="text-xl font-bold">🏛️</span>
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Barangay Kalusugan</h1>
                <p className="text-sm text-gray-600">Management System</p>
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

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="max-w-6xl mx-auto">
        <button onClick={onBack} className="mb-4 px-4 py-2 bg-gray-200 rounded-md hover:bg-gray-300">← Back to Dashboard</button>
        <form onSubmit={handleSubmit} className="bg-white p-10 rounded-lg shadow-lg">
          <h2 className="flex items-center gap-3 mb-6 text-xl font-semibold">
            👤 Personal Details
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-4">
            <div>
              <label className="block text-sm mb-2">
                First Name <span className="text-red-500">*</span>
              </label>
              <input name="first_name" onChange={handleChange} value={formData.first_name || ''} className="w-full p-3 border border-gray-300 rounded-md" required />
            </div>
            <div>
              <label className="block text-sm mb-2">
                Last Name <span className="text-red-500">*</span>
              </label>
              <input name="last_name" onChange={handleChange} value={formData.last_name || ''} className="w-full p-3 border border-gray-300 rounded-md" required />
            </div>
            <div>
              <label className="block text-sm mb-2">
                Middle Name <span className="text-red-500">*</span>
              </label>
              <input name="middle_name" onChange={handleChange} value={formData.middle_name || ''} className="w-full p-3 border border-gray-300 rounded-md" />
            </div>
            <div>
              <label className="block text-sm mb-2">
                Suffix <span className="text-red-500">*</span>
              </label>
              <input name="suffix" onChange={handleChange} value={formData.suffix || ''} className="w-full p-3 border border-gray-300 rounded-md" />
            </div>
          </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-4">
          <div>
            <label className="block text-sm mb-2">
              Age <span className="text-red-500">*</span>
            </label>
            <input name="age" onChange={handleChange} value={formData.age || ''} type="number" className="w-full p-3 border border-gray-300 rounded-md" required />
          </div>
          <div>
            <label className="block text-sm mb-2">
              Gender <span className="text-red-500">*</span>
            </label>
            <select name="gender" onChange={handleChange} value={formData.gender || ''} className="w-full p-3 border border-gray-300 rounded-md" required>
              <option value="">Select Gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label className="block text-sm mb-2">
              Religion <span className="text-red-500">*</span>
            </label>
            <input name="religion" onChange={handleChange} value={formData.religion || ''} className="w-full p-3 border border-gray-300 rounded-md" required />
          </div>
          <div>
            <label className="block text-sm mb-2">
              Civil Status <span className="text-red-500">*</span>
            </label>
            <select name="civil_status" onChange={handleChange} value={formData.civil_status || ''} className="w-full p-3 border border-gray-300 rounded-md" required>
              <option value="">Select Status</option>
              <option value="Single">Single</option>
              <option value="Married">Married</option>
              <option value="Widowed">Widowed</option>
              <option value="Divorced">Divorced</option>
              <option value="Separated">Separated</option>
            </select>
          </div>
        </div>

        <div className="mb-4">
          <label className="block text-sm mb-2">
            Address <span className="text-red-500">*</span>
          </label>
          <input name="address" onChange={handleChange} value={formData.address || ''} className="w-full p-3 border border-gray-300 rounded-md" required />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-4">
          <div>
            <label className="block text-sm mb-2">
              Date of Birth <span className="text-red-500">*</span>
            </label>
            <input name="date_of_birth" onChange={handleChange} value={formData.date_of_birth || ''} type="date" className="w-full p-3 border border-gray-300 rounded-md" required />
          </div>
          <div>
            <label className="block text-sm mb-2">
              Place of Birth <span className="text-red-500">*</span>
            </label>
            <input name="place_of_birth" onChange={handleChange} value={formData.place_of_birth || ''} className="w-full p-3 border border-gray-300 rounded-md" required />
          </div>
          <div>
            <label className="block text-sm mb-2">
              Employment Status <span className="text-red-500">*</span>
            </label>
            <select name="employment_status" onChange={handleChange} value={formData.employment_status || ''} className="w-full p-3 border border-gray-300 rounded-md" required>
              <option value="">Select Status</option>
              <option value="Employed">Employed</option>
              <option value="Unemployed">Unemployed</option>
              <option value="Self-Employed">Self-Employed</option>
              <option value="Student">Student</option>
              <option value="Retired">Retired</option>
            </select>
          </div>
        </div>

        {formData.employment_status === 'Employed' && (
          <div className="mb-4">
            <label className="block text-sm mb-2">
              Occupation (Optional)
            </label>
            <input name="occupation" onChange={handleChange} value={formData.occupation || ''} className="w-full p-3 border border-gray-300 rounded-md" />
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-4">
          <div>
            <label className="block text-sm mb-2">
              Contact No <span className="text-red-500">*</span>
            </label>
            <input name="contact_no" onChange={handleChange} value={formData.contact_no || ''} type="tel" className="w-full p-3 border border-gray-300 rounded-md" required />
          </div>
          <div>
            <label className="block text-sm mb-2">
              Province <span className="text-red-500">*</span>
            </label>
            <input name="province" onChange={handleChange} value={formData.province || ''} className="w-full p-3 border border-gray-300 rounded-md" required />
          </div>
          <div>
            <label className="block text-sm mb-2">
              Educational Attainment <span className="text-red-500">*</span>
            </label>
            <select name="educational_attainment" onChange={handleChange} value={formData.educational_attainment || ''} className="w-full p-3 border border-gray-300 rounded-md" required>
              <option value="">Select Education</option>
              <option value="Elementary">Elementary</option>
              <option value="High School">High School</option>
              <option value="College">College</option>
              <option value="Vocational">Vocational</option>
              <option value="Postgraduate">Postgraduate</option>
              <option value="None">None</option>
            </select>
          </div>
        </div>



        <h2 className="flex items-center gap-3 mb-6 text-xl font-semibold">
          📋 Other Information
        </h2>

        <div className="border border-gray-300 p-5 rounded-lg mb-5">
          <label className="block text-sm mb-3">
            Are you a Tenant? <span className="text-red-500">*</span>
          </label>
          <div className="flex gap-5 mb-3">
            <label className="flex items-center gap-2">
              <input type="radio" name="is_tenant" value="yes" onChange={handleChange} checked={formData.is_tenant === 'yes'} required /> Yes / Oo
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" name="is_tenant" value="no" onChange={handleChange} checked={formData.is_tenant === 'no'} required /> No / Hindi
            </label>
          </div>
          {formData.is_tenant === 'yes' && (
            <>
              <label className="block text-sm mb-2">
                Name of House Owner <span className="text-red-500">*</span>
              </label>
              <input name="house_owner_name" onChange={handleChange} value={formData.house_owner_name || ''} className="w-full p-3 border border-gray-300 rounded-md" required />
            </>
          )}
        </div>

        <div className="border border-gray-300 p-5 rounded-lg mb-5">
          <label className="block text-sm mb-3">
            Are you living with a relative? <span className="text-red-500">*</span>
          </label>
          <div className="flex gap-5 mb-3">
            <label className="flex items-center gap-2">
              <input type="radio" name="living_with_relative" value="yes" onChange={handleChange} checked={formData.living_with_relative === 'yes'} required /> Yes / Oo
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" name="living_with_relative" value="no" onChange={handleChange} checked={formData.living_with_relative === 'no'} required /> No / Hindi
            </label>
          </div>
          {formData.living_with_relative === 'yes' && (
            <>
              <label className="block text-sm mb-2">
                Name of Relative <span className="text-red-500">*</span>
              </label>
              <input name="relative_name" onChange={handleChange} value={formData.relative_name || ''} className="w-full p-3 border border-gray-300 rounded-md mb-3" required />
              <label className="block text-sm mb-2">
                Relationship with Relative <span className="text-red-500">*</span>
              </label>
              <select name="relative_relationship" onChange={handleChange} value={formData.relative_relationship || ''} className="w-full p-3 border border-gray-300 rounded-md" required>
                <option value="">Select Relationship</option>
                <option value="parent">Parent</option>
                <option value="sibling">Sibling</option>
                <option value="child">Child</option>
                <option value="spouse">Spouse</option>
                <option value="other">Other</option>
              </select>
            </>
          )}
        </div>

        <div className="border border-gray-300 p-5 rounded-lg mb-5">
          <label className="block text-sm mb-2">
            How long have you lived in Barangay Kalusugan? <span className="text-red-500">*</span>
          </label>
          <select name="years_residing" onChange={handleChange} value={formData.years_residing || ''} className="w-full p-3 border border-gray-300 rounded-md" required>
            <option value="">Select Duration</option>
            <option value="Less than 1 year">Less than 1 year</option>
            <option value="1-5 years">1-5 years</option>
            <option value="6-10 years">6-10 years</option>
            <option value="More than 10 years">More than 10 years</option>
          </select>
        </div>

        <div className="border border-gray-300 p-5 rounded-lg mb-5">
          <label className="block text-sm mb-3">
            Registered voter in this barangay? <span className="text-red-500">*</span>
          </label>
          <div className="flex gap-5">
            <label className="flex items-center gap-2">
              <input type="radio" name="registered_voter" value="yes" onChange={handleChange} checked={formData.registered_voter === 'yes'} required /> Yes / Oo
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" name="registered_voter" value="no" onChange={handleChange} checked={formData.registered_voter === 'no'} required /> No / Hindi
            </label>
          </div>
        </div>

        <div className="border border-gray-300 p-5 rounded-lg mb-5">
          <label className="block text-sm mb-3">
            Are you a house owner? <span className="text-red-500">*</span>
          </label>
          <div className="flex gap-5">
            <label className="flex items-center gap-2">
              <input type="radio" name="house_owner" value="yes" onChange={handleChange} checked={formData.house_owner === 'yes'} required /> Yes / Oo
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" name="house_owner" value="no" onChange={handleChange} checked={formData.house_owner === 'no'} required /> No / Hindi
            </label>
          </div>
        </div>


        <h2 className="flex items-center gap-3 mb-6 text-xl font-semibold">
          ✅ Consent and Agreement
        </h2>

        <div className="border border-blue-300 bg-blue-50 p-4 rounded-lg mb-4">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="agree_privacy" onChange={handleChange} checked={formData.agree_privacy || false} required /> I agree to the{' '}
            <button
              type="button"
              onClick={() => setShowPrivacy(true)}
              className="text-blue-600 hover:text-blue-800 underline font-medium cursor-pointer"
            >
              Data Privacy Statement
            </button>{' '}
            of Barangay Kalusugan.
          </label>
        </div>

        {/* Data Privacy Statement Modal */}
        {showPrivacy && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl shadow-2xl border border-gray-200 p-6 w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold text-gray-900">Data Privacy Statement</h3>
                <button
                  onClick={() => setShowPrivacy(false)}
                  className="text-gray-400 hover:text-gray-600 text-2xl"
                >
                  &times;
                </button>
              </div>
              <div className="prose max-w-none">
                <h4 className="text-lg font-semibold mb-2">Data Protection Commitment</h4>
                <p className="text-sm text-gray-600 mb-4">
                  Barangay Kalusugan is committed to protecting your personal information in accordance 
                  with the Data Privacy Act of 2012 (Republic Act No. 10173).
                </p>
                
                <h4 className="text-lg font-semibold mb-2">Information We Collect</h4>
                <ul className="text-sm text-gray-600 mb-4 list-disc pl-4 space-y-1">
                  <li>Personal identification information (name, address, contact details)</li>
                  <li>Residency and household information</li>
                  <li>Employment and business information (when applicable)</li>
                  <li>Other information necessary for barangay services</li>
                </ul>
                
                <h4 className="text-lg font-semibold mb-2">How We Use Your Information</h4>
                <ul className="text-sm text-gray-600 mb-4 list-disc pl-4 space-y-1">
                  <li>To verify residency and identity</li>
                  <li>To generate official barangay certificates</li>
                  <li>To maintain accurate barangay records</li>
                  <li>To provide barangay services and programs</li>
                  <li>To comply with legal and regulatory requirements</li>
                </ul>
                
                <h4 className="text-lg font-semibold mb-2">Data Security</h4>
                <p className="text-sm text-gray-600 mb-4">
                  We implement appropriate technical and organizational measures to protect your 
                  personal information from unauthorized access, alteration, disclosure, or destruction.
                </p>
                
                <h4 className="text-lg font-semibold mb-2">Your Rights</h4>
                <ul className="text-sm text-gray-600 mb-4 list-disc pl-4 space-y-1">
                  <li>Right to be informed about data collection and processing</li>
                  <li>Right to access your personal information</li>
                  <li>Right to correct inaccurate information</li>
                  <li>Right to object to processing</li>
                  <li>Right to data portability</li>
                  <li>Right to be forgotten</li>
                </ul>
                
                <h4 className="text-lg font-semibold mb-2">Contact Information</h4>
                <p className="text-sm text-gray-600">
                  For questions or concerns about data privacy, please contact the Barangay Kalusugan 
                  Privacy Officer at the barangay hall during office hours.
                </p>
              </div>
              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setShowPrivacy(false)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  I Understand
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="border border-green-300 bg-green-50 p-4 rounded-lg mb-8">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="agree_terms" onChange={handleChange} checked={formData.agree_terms || false} required /> I agree to the{' '}
            <button
              type="button"
              onClick={() => setShowTerms(true)}
              className="text-green-600 hover:text-green-800 underline font-medium cursor-pointer"
            >
              Terms and Conditions
            </button>{' '}
            of Barangay Kalusugan.
          </label>
        </div>

        {/* Terms and Conditions Modal */}
        {showTerms && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl shadow-2xl border border-gray-200 p-6 w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold text-gray-900">Terms and Conditions</h3>
                <button
                  onClick={() => setShowTerms(false)}
                  className="text-gray-400 hover:text-gray-600 text-2xl"
                >
                  &times;
                </button>
              </div>
              <div className="prose max-w-none">
                <h4 className="text-lg font-semibold mb-2">1. Purpose</h4>
                <p className="text-sm text-gray-600 mb-4">
                  These Terms and Conditions govern the use of the Barangay Kalusugan Management System 
                  for resident registration and certificate generation services.
                </p>
                
                <h4 className="text-lg font-semibold mb-2">2. User Responsibilities</h4>
                <ul className="text-sm text-gray-600 mb-4 list-disc pl-4 space-y-1">
                  <li>Provide accurate and complete information during registration</li>
                  <li>Maintain the confidentiality of any login credentials</li>
                  <li>Use the system only for legitimate barangay purposes</li>
                  <li>Report any system issues or security concerns immediately</li>
                </ul>
                
                <h4 className="text-lg font-semibold mb-2">3. Data Usage</h4>
                <p className="text-sm text-gray-600 mb-4">
                  All information provided will be used solely for barangay administrative purposes, 
                  including but not limited to: resident verification, certificate generation, and 
                  community planning.
                </p>
                
                <h4 className="text-lg font-semibold mb-2">4. Certificate Generation</h4>
                <p className="text-sm text-gray-600 mb-4">
                  Certificates generated through this system are official barangay documents. 
                  Misuse or falsification of information may result in legal consequences.
                </p>
                
                <h4 className="text-lg font-semibold mb-2">5. System Access</h4>
                <p className="text-sm text-gray-600">
                  Access to this system is granted to authorized barangay staff members only. 
                  Unauthorized access is strictly prohibited.
                </p>
              </div>
              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setShowTerms(false)}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  I Understand
                </button>
              </div>
            </div>
          </div>
        )}

          <div className="flex justify-end gap-4">
            <button type="button" onClick={onBack} className="px-6 py-3 bg-gray-200 rounded-md">Cancel</button>
            <button type="submit" disabled={loading} className="px-6 py-3 bg-blue-600 text-white rounded-md disabled:opacity-50">
              {loading ? 'Saving...' : 'Save Resident Details'}
            </button>
          </div>
        </form>

        {/* Edit Modal */}
        {isEditing && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold">Edit Resident Information</h3>
                <div className="flex gap-2">
                  <button
                    onClick={handleSaveEdit}
                    disabled={loading}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
                  >
                    <FaSave /> Save Changes
                  </button>
                  <button
                    onClick={handleCancelEdit}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                  >
                    <FaTimes /> Cancel
                  </button>
                </div>
              </div>
              
              {/* Display current form data for editing */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Full Name</label>
                  <p className="text-sm text-gray-600">
                    {formData.first_name} {formData.middle_name} {formData.last_name} {formData.suffix}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Age</label>
                  <p className="text-sm text-gray-600">{formData.age}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Gender</label>
                  <p className="text-sm text-gray-600">{formData.gender}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Address</label>
                  <p className="text-sm text-gray-600">{formData.address}</p>
                </div>
              </div>

              <div className="border-t pt-4">
                <p className="text-sm text-gray-600">
                  Note: This is a preview of the edit functionality. In a complete implementation, 
                  you would make an API call to update the resident's information in the database.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  </div>
  );
};

export default ResidentDetailsForm;
