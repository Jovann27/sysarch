import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { authenticatedGet, authenticatedPost } from '../../utils/api';

const Dashboard = ({ onNavigate, onLogout }) => {
  const [records, setRecords] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedResident, setSelectedResident] = useState(null);
  const [showCertificateModal, setShowCertificateModal] = useState(false);
  const [certificateLogs, setCertificateLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [showCertificateForms, setShowCertificateForms] = useState(false);
  const [selectedCertificateType, setSelectedCertificateType] = useState('');

  useEffect(() => {
    fetchRecords();
    fetchStats();
  }, []);

  const StatCard = ({ title, value, icon, color, change }) => (
    <div className={`bg-white rounded-xl p-6 shadow-sm border-l-4 ${color}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-3xl font-bold text-gray-900">{value || 0}</p>
          {change && (
            <p className="text-sm text-green-600 mt-1">{change}</p>
          )}
        </div>
        <div className="text-4xl">{icon}</div>
      </div>
    </div>
  );

  const QuickActionCard = ({ title, description, icon, onClick, color = "bg-blue-50 hover:bg-blue-100" }) => (
    <div
      onClick={onClick}
      className={`${color} rounded-xl p-6 cursor-pointer transition-all duration-200 hover:shadow-lg border border-gray-200`}
    >
      <div className="flex items-center gap-4">
        <div className="text-3xl">{icon}</div>
        <div>
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          <p className="text-sm text-gray-600">{description}</p>
        </div>
      </div>
    </div>
  );

const fetchRecords = async (search = '', limit = 1000) => {
  try {
    const params = { search, limit };
    // Fetch only from resident_details table to avoid duplicates
    const result = await authenticatedGet('/api/resident-details', params);
    if (result.success) {
      setRecords(result.data);
      if (search) {
        toast.success('Records loaded successfully');
      } else {
        toast.success(`Loaded ${result.data.length} residents from database`);
      }
    } else {
      toast.error('Failed to load records');
    }
  } catch (error) {
    console.error('Error fetching records:', error);
    toast.error('Error fetching records. Please check if the server is running.');
  }
};

const fetchStats = async () => {
  if (statsLoading) return; // Prevent multiple simultaneous calls

  setStatsLoading(true);
  try {
    const result = await authenticatedGet('/api/stats');
    if (result.success) {
      setStats(result.data);
    } else {
      toast.error('Failed to load statistics');
    }
  } catch (error) {
    console.error('Error fetching stats:', error);
    toast.error('Error fetching statistics');
  } finally {
    setStatsLoading(false);
    setLoading(false);
  }
};

  const handleSearch = (e) => {
    e.preventDefault();
    fetchRecords(searchTerm);
  };

  const handleClearSearch = () => {
    setSearchTerm('');
    fetchRecords(); // Reload all records
  };

const handleSelectResident = async (residentId) => {
  try {
    setLoading(true);

    // Since we're now only fetching from resident_details table, the ID is just the numeric ID
    const actualId = residentId;

    // Fetch the resident details directly from the resident_details table
    const result = await authenticatedGet(`/api/records/personal/${actualId}`);

    if (result.success) {
      // Ensure we have all the data properly structured
      const residentData = {
        ...result.data,
        // Add any missing fields that might be needed for certificates
        id: actualId,
        record_type: 'personal'
      };

      setSelectedResident(residentData);
      setShowCertificateModal(true);

      // Fetch certificate logs for this resident
      await fetchCertificateLogs(residentData);
    } else {
      toast.error('Failed to load resident details');
    }
  } catch (error) {
    console.error('Error fetching resident details:', error);
    toast.error('Error loading resident details. Please check if the server is running.');
  } finally {
    setLoading(false);
  }
};

// Function to fetch certificate logs for a resident
const fetchCertificateLogs = async (residentData) => {
  try {
    setLogsLoading(true);
    const result = await authenticatedGet(`/api/certificate-logs`);
    
    if (result.success) {
      // Filter logs to show only those for the selected resident
      const residentName = residentData?.full_name || 
                          `${residentData?.first_name || ''} ${residentData?.middle_name || ''} ${residentData?.last_name || ''}`.trim();
      
      const filteredLogs = result.data.filter(log => 
        log.name && residentName && 
        log.name.toLowerCase().includes(residentName.toLowerCase())
      );
      
      setCertificateLogs(filteredLogs);
    } else {
      console.warn('Failed to fetch certificate logs:', result.message);
      setCertificateLogs([]);
    }
  } catch (error) {
    console.error('Error fetching certificate logs:', error);
    toast.error('Failed to load certificate logs');
    setCertificateLogs([]);
  } finally {
    setLogsLoading(false);
  }
};

  const handleGenerateCertificate = (certificateType) => {
    if (!selectedResident) {
      console.error('No resident selected for certificate generation');
      toast.error('Please select a resident first');
      return;
    }

    if (!certificateType) {
      console.error('No certificate type selected');
      toast.error('Please select a certificate type');
      return;
    }

    // Get selected purpose from the dropdown
    const purposeSelect = document.getElementById('purpose-select');
    const selectedPurpose = purposeSelect ? purposeSelect.value : '';

    if (!selectedPurpose) {
      toast.error('Please select a purpose for the certificate');
      return;
    }

    try {
      // Prepare resident data for certificate form with proper field mapping
      let certificateData = prepareCertificateData(selectedResident, certificateType, selectedPurpose);

      // If forms are shown, collect additional form data
      if (showCertificateForms && selectedCertificateType === certificateType) {
        if (certificateType === 'business') {
          certificateData = collectBusinessFormData(certificateData);
        } else if (certificateType === 'kasambahay') {
          certificateData = collectKasambahayFormData(certificateData);
        }
      }

      console.log('Passing complete resident data to certificate form:', certificateData);

      setShowCertificateModal(false);

      // Navigate to the appropriate certificate form with the resident data
      if (certificateType === 'indigency') {
        onNavigate('certificate-of-indigency', certificateData);
      } else if (certificateType === 'residency') {
        onNavigate('certificate-residency', certificateData);
      } else if (certificateType === 'residency2') {
        onNavigate('certificate-residency2', certificateData);
      } else if (certificateType === 'employment') {
        onNavigate('certificate-of-employment', certificateData);
      } else if (certificateType === 'business') {
        // For business permits, pass the form data as formData prop
        onNavigate('certificate-business-permit', { 
          data: certificateData,
          formData: certificateData 
        });
      } else if (certificateType === 'kasambahay') {
        onNavigate('certificate-kasambahay', certificateData);
      } else {
        onNavigate('personal', certificateData);
      }

      // Success feedback
      toast.success(`Redirecting to ${certificateType} form with resident data`);

    } catch (error) {
      console.error('Error preparing certificate data:', error);
      toast.error(`Error preparing certificate data: ${error.message}`);
    }
  };

  // Helper function to collect business permit form data
  const collectBusinessFormData = (certificateData) => {
    const formData = new FormData();
    
    // Collect all form elements
    const applicationType = document.querySelector('input[name="applicationType"]:checked');
    const date = document.querySelector('input[name="date"]');
    const businessName = document.querySelector('input[name="businessName"]');
    const natureOfBusiness = document.querySelector('input[name="natureOfBusiness"]');
    const proprietorName = document.querySelector('input[name="proprietorName"]');
    const businessAddress = document.querySelector('input[name="businessAddress"]');
    const brnNumber = document.querySelector('input[name="brnNumber"]');
    const dtiNumber = document.querySelector('input[name="dtiNumber"]');
    const mayorsPermitNumber = document.querySelector('input[name="mayorsPermitNumber"]');
    const dateIssued = document.querySelector('input[name="dateIssued"]');
    const emailAddress = document.querySelector('input[name="emailAddress"]');
    const contactNumber = document.querySelector('input[name="contactNumber"]');
    const representativeName = document.querySelector('input[name="representativeName"]');
    const position = document.querySelector('input[name="position"]');
    const amountPaid = document.querySelector('input[name="amountPaid"]');
    const datePaid = document.querySelector('input[name="datePaid"]');
    const orNumber = document.querySelector('input[name="orNumber"]');
    const privacyConsent = document.querySelector('input[name="privacyConsent"]');

    // Validate required fields
    const requiredFields = [
      { field: applicationType, name: 'Application Type' },
      { field: date, name: 'Date' },
      { field: businessName, name: 'Business Name' },
      { field: natureOfBusiness, name: 'Nature of Business' },
      { field: proprietorName, name: 'Proprietor Name' },
      { field: businessAddress, name: 'Business Address' },
      { field: brnNumber, name: 'BRN Registration Number' },
      { field: dtiNumber, name: 'DTI Number' },
      { field: mayorsPermitNumber, name: 'Mayor\'s Permit Number' },
      { field: dateIssued, name: 'Date Issued' },
      { field: emailAddress, name: 'Email Address' },
      { field: contactNumber, name: 'Contact Number' },
      { field: representativeName, name: 'Representative Name' },
      { field: position, name: 'Position' },
      { field: amountPaid, name: 'Amount Paid' },
      { field: datePaid, name: 'Date Paid' },
      { field: orNumber, name: 'O.R. Number' },
      { field: privacyConsent, name: 'Privacy Consent' }
    ];

    for (const { field, name } of requiredFields) {
      if (!field || (!field.value && field.type !== 'checkbox') || (field.type === 'checkbox' && !field.checked)) {
        toast.error(`Please fill in the ${name} field`);
        throw new Error(`Missing required field: ${name}`);
      }
    }

    // Merge form data with certificate data
    return {
      ...certificateData,
      // Business permit specific fields
      application_type: applicationType.value,
      application_date: date.value,
      business_name: businessName.value,
      business_type: natureOfBusiness.value,
      proprietor_name: proprietorName.value,
      business_address: businessAddress.value,
      brn_number: brnNumber.value,
      dti_number: dtiNumber.value,
      mayors_permit_number: mayorsPermitNumber.value,
      date_issued: dateIssued.value,
      email_address: emailAddress.value,
      contact_no: contactNumber.value,
      representative_name: representativeName.value,
      position: position.value,
      amount_paid: amountPaid.value,
      date_paid: datePaid.value,
      or_number: orNumber.value,
      privacy_consent: privacyConsent.checked,
      
      // Add form completion flag
      form_completed: true,
      form_type: 'business_permit'
    };
  };

  // Helper function to collect kasambahay form data
  const collectKasambahayFormData = (certificateData) => {
    const formData = new FormData();
    
    // Collect all form elements
    const employerName = document.querySelector('input[name="employer_name"]');
    const employerAddress = document.querySelector('input[name="employer_address"]');
    const monthlySalary = document.querySelector('select[name="monthly_salary"]');
    const natureOfWork = document.querySelector('select[name="nature_of_work"]');
    const employmentArrangement = document.querySelector('select[name="employment_arrangement"]');
    const sssNo = document.querySelector('input[name="sss_no"]');
    const pagibigNo = document.querySelector('input[name="pagibig_no"]');
    const philhealthNo = document.querySelector('input[name="philhealth_no"]');
    const spouseName = document.querySelector('input[name="spouse_name"]');
    const fatherName = document.querySelector('input[name="father_name"]');
    const fatherAddress = document.querySelector('input[name="father_address"]');
    const motherName = document.querySelector('input[name="mother_name"]');
    const motherAddress = document.querySelector('input[name="mother_address"]');
    const emergencyContactPerson = document.querySelector('input[name="emergency_contact_person"]');
    const emergencyContactNo = document.querySelector('input[name="emergency_contact_no"]');
    const kasambahayAgreeTerms = document.querySelector('input[name="kasambahay_agree_terms"]');

    // Validate required fields
    const requiredFields = [
      { field: employerName, name: 'Employer Name' },
      { field: employerAddress, name: 'Employer Address' },
      { field: monthlySalary, name: 'Monthly Salary' },
      { field: natureOfWork, name: 'Nature of Work' },
      { field: employmentArrangement, name: 'Employment Arrangement' },
      { field: sssNo, name: 'SSS No.' },
      { field: pagibigNo, name: 'PAG-IBIG No.' },
      { field: philhealthNo, name: 'PhilHealth No.' },
      { field: fatherName, name: 'Father\'s Name' },
      { field: fatherAddress, name: 'Father\'s Address' },
      { field: motherName, name: 'Mother\'s Name' },
      { field: motherAddress, name: 'Mother\'s Address' },
      { field: emergencyContactPerson, name: 'Emergency Contact Person' },
      { field: emergencyContactNo, name: 'Emergency Contact No.' },
      { field: kasambahayAgreeTerms, name: 'Terms and Conditions' }
    ];

    for (const { field, name } of requiredFields) {
      if (!field || (!field.value && field.type !== 'checkbox') || (field.type === 'checkbox' && !field.checked)) {
        toast.error(`Please fill in the ${name} field`);
        throw new Error(`Missing required field: ${name}`);
      }
    }

    // Merge form data with certificate data
    return {
      ...certificateData,
      // Kasambahay specific fields
      employer_name: employerName.value,
      employer_address: employerAddress.value,
      monthly_salary: monthlySalary.value,
      nature_of_work: natureOfWork.value,
      employment_arrangement: employmentArrangement.value,
      sss_no: sssNo.value,
      pagibig_no: pagibigNo.value,
      philhealth_no: philhealthNo.value,
      spouse_name: spouseName.value || '',
      father_name: fatherName.value,
      father_address: fatherAddress.value,
      mother_name: motherName.value,
      mother_address: motherAddress.value,
      emergency_contact_person: emergencyContactPerson.value,
      emergency_contact_no: emergencyContactNo.value,
      kasambahay_agree_terms: kasambahayAgreeTerms.checked,
      
      // Add form completion flag
      form_completed: true,
      form_type: 'kasambahay'
    };
  };

  // Helper function to prepare certificate data with proper field mapping
  const prepareCertificateData = (resident, certificateType, purpose) => {
    // Extract and parse name components
    const nameComponents = parseNameComponents(resident);
    
    // Extract and normalize address
    const address = normalizeAddress(resident);
    
    // Extract and normalize other fields
    const age = normalizeAge(resident);
    const civilStatus = normalizeCivilStatus(resident);
    const dateOfBirth = normalizeDateOfBirth(resident);
    const gender = normalizeGender(resident);
    const occupation = normalizeOccupation(resident);
    const citizenship = normalizeCitizenship(resident);
    const religion = normalizeReligion(resident);

    // Base certificate data structure
    const certificateData = {
      // Name components - required by certificate forms
      first_name: nameComponents.first_name || '',
      middle_name: nameComponents.middle_name || '',
      last_name: nameComponents.last_name || '',
      suffix: nameComponents.suffix || '',
      full_name: nameComponents.full_name || '',

      // Address - required by certificate forms
      address: address,

      // Personal information
      age: age,
      civil_status: civilStatus,
      date_of_birth: dateOfBirth,
      gender: gender,
      occupation: occupation,
      citizenship: citizenship,
      religion: religion,

      // Certificate specific data
      certificate_type: certificateType,
      purpose: purpose,
      date_issued: new Date().toISOString().split('T')[0],

      // Boolean fields with proper defaults
      pwd: normalizeBoolean(resident.pwd),
      tenant: normalizeBoolean(resident.is_tenant || resident.tenant),
      living_with_relative: normalizeBoolean(resident.living_with_relative),
      registered_voter: normalizeBoolean(resident.registered_voter),
      house_owner: normalizeBoolean(resident.house_owner),
      kasambahay: normalizeBoolean(resident.is_kasambahay || resident.kasambahay),

      // Additional fields that might be needed for different certificates
      business_name: resident.business_name || resident.business_name || '',
      business_address: resident.business_address || resident.business_full_address || '',
      business_type: resident.business_type || resident.business_nature || '',
      business_owner: resident.business_owner || resident.business_owner_name || '',
      
      employer_name: resident.employer_name || resident.employer_full_name || '',
      employer_address: resident.employer_address || resident.employer_full_address || '',
      
      household_head: resident.household_head || resident.head_of_household || '',
      household_members: resident.household_members || resident.number_of_household_members || '',
      years_residing: resident.years_residing || resident.residency_length || '',
      educational_attainment: resident.educational_attainment || '',
      employment_status: resident.employment_status || '',

      // Contact and identification fields
      contact_no: resident.contact_no || resident.phone_number || resident.contact_number || '',
      place_of_birth: resident.place_of_birth || resident.birth_place || '',
      province: resident.province || 'Quezon City',
      
      // Business permit specific fields
      amount_paid: resident.amount_paid || resident.payment_amount || '',
      date_paid: resident.date_paid || resident.payment_date || '',
      or_number: resident.or_number || resident.or_no || '',
      received_by: resident.received_by || resident.collector_name || '',
      date_received: resident.date_received || resident.collection_date || '',
      valid_until: resident.valid_until || resident.expiry_date || '',
      control_number: resident.control_number || resident.reference_number || '',
      applicant_signature: resident.applicant_signature || '',
      
      // Kasambahay specific fields
      nature_of_work: resident.nature_of_work || '',
      employment_arrangement: resident.employment_arrangement || '',
      monthly_salary: resident.monthly_salary || '',
      employment_start_date: resident.employment_start_date || '',
      employment_end_date: resident.employment_end_date || '',
      
      // RBI specific fields
      household_no: resident.household_no || resident.household_number || '',
      relationship_to_head: resident.relationship_to_head || '',
      
      // Application metadata
      application_type: resident.application_type || 'NEW',
      application_date: resident.application_date || new Date().toISOString().split('T')[0],
      brn_number: resident.brn_number || '',
      dti_number: resident.dti_number || '',
      mayors_permit_number: resident.mayors_permit_number || '',
      email_address: resident.email_address || resident.email || '',
      representative_name: resident.representative_name || '',
      position: resident.position || '',
      privacy_consent: resident.privacy_consent || true,

      // Metadata
      record_id: resident.id || resident.resident_id || '',
      record_type: resident.record_type || resident.type || '',
      source_system: 'dashboard_selection'
    };

    // Add certificate-specific validations and warnings
    if (certificateType === 'employment' && !certificateData.occupation) {
      toast.warning('Occupation field is recommended for employment certificate');
    }

    if (certificateType === 'residency' && !certificateData.years_residing) {
      toast.warning('Years residing field is recommended for residency certificate');
    }

    if (certificateType === 'business' && !certificateData.business_name) {
      toast.warning('Business name field is required for business permit certificate');
    }

    if (certificateType === 'indigency' && !certificateData.purpose) {
      toast.warning('Purpose field is required for indigency certificate');
    }

    return certificateData;
  };

  // Helper function to parse name components from various field formats
  const parseNameComponents = (resident) => {
    let fullName = '';
    
    // Try to get full name from different possible fields
    if (resident.record_type === 'personal') {
      if (resident.full_name) {
        fullName = resident.full_name;
      } else if (resident.first_name && resident.last_name) {
        fullName = `${resident.first_name} ${resident.middle_name || ''} ${resident.last_name} ${resident.suffix || ''}`.trim();
      } else if (resident.name) {
        fullName = resident.name;
      } else if (resident.resident_name) {
        fullName = resident.resident_name;
      } else if (resident.proprietor_name) {
        fullName = resident.proprietor_name;
      } else if (resident.employer_name) {
        fullName = resident.employer_name;
      }
    } else if (resident.record_type === 'kasambahay') {
      fullName = resident.employer_name || resident.employer_full_name || resident.name || '';
    } else if (resident.record_type === 'business') {
      fullName = resident.proprietor_name || resident.business_name || resident.name || '';
    } else if (resident.record_type === 'rbi') {
      fullName = resident.name || resident.full_name || resident.resident_name || '';
    } else {
      fullName = resident.name || resident.full_name || resident.resident_name || resident.proprietor_name || resident.employer_name || '';
    }

    // Parse name components
    const nameParts = fullName.trim().split(/\s+/);
    let first_name = '';
    let middle_name = '';
    let last_name = '';
    let suffix = '';

    if (nameParts.length >= 1) {
      last_name = nameParts[nameParts.length - 1];
    }
    if (nameParts.length >= 2) {
      first_name = nameParts[0];
    }
    if (nameParts.length >= 3) {
      middle_name = nameParts.slice(1, -1).join(' ');
    }

    // Check for common suffixes
    const suffixes = ['Jr.', 'Sr.', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
    const lastPart = nameParts[nameParts.length - 1];
    if (suffixes.includes(lastPart)) {
      suffix = lastPart;
      last_name = nameParts[nameParts.length - 2] || last_name;
    }

    return {
      first_name,
      middle_name,
      last_name,
      suffix,
      full_name: fullName
    };
  };

  // Helper function to normalize address
  const normalizeAddress = (resident) => {
    let address = '';

    if (resident.record_type === 'personal') {
      address = resident.address || resident.resident_address || resident.resident_full_address || resident.business_address || resident.employer_address || '';
    } else if (resident.record_type === 'kasambahay') {
      address = resident.employer_address || resident.employer_full_address || resident.address || '';
    } else if (resident.record_type === 'business') {
      address = resident.business_address || resident.business_full_address || resident.address || '';
    } else if (resident.record_type === 'rbi') {
      address = resident.address || resident.resident_address || resident.resident_full_address || '';
    } else {
      address = resident.address || resident.resident_address || resident.resident_full_address || resident.business_address || resident.employer_address || '';
    }

    return address.trim();
  };

  // Helper function to normalize age
  const normalizeAge = (resident) => {
    return resident.age || resident.resident_age || resident.age || '';
  };

  // Helper function to normalize civil status
  const normalizeCivilStatus = (resident) => {
    const status = resident.civil_status || resident.resident_civil_status || resident.civil_status || '';
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  // Helper function to normalize date of birth
  const normalizeDateOfBirth = (resident) => {
    return resident.date_of_birth || resident.resident_date_of_birth || resident.birth_date || '';
  };

  // Helper function to normalize gender
  const normalizeGender = (resident) => {
    const gender = resident.gender || resident.resident_gender || resident.sex || 'Male';
    return gender.charAt(0).toUpperCase() + gender.slice(1);
  };

  // Helper function to normalize occupation
  const normalizeOccupation = (resident) => {
    return resident.occupation || resident.resident_occupation || resident.job || '';
  };

  // Helper function to normalize citizenship
  const normalizeCitizenship = (resident) => {
    return resident.citizenship || resident.resident_citizenship || 'Filipino';
  };

  // Helper function to normalize religion
  const normalizeReligion = (resident) => {
    return resident.religion || resident.resident_religion || 'Catholic';
  };

  // Helper function to normalize boolean values
  const normalizeBoolean = (value) => {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'string') {
      return value.toLowerCase() === 'yes' || value.toLowerCase() === 'true' || value === '1';
    }
    if (typeof value === 'number') {
      return value === 1;
    }
    return false;
  };

  // Get all records (filter functionality removed)
  const getFilteredRecords = () => {
    return records;
  };

  // Get unique residents by person (not by record type) to prevent duplicates
  const getUniqueResidents = () => {
    const seenResidents = new Set();
    const uniqueResidents = [];
    
    // Process records in order to maintain resident ID sequence
    for (const record of getFilteredRecords()) {
      // Create a unique key based on name and address only (not record type)
      // This ensures the same person appears only once regardless of how many record types they have
      const name = record.name || 
                   (record.first_name && record.last_name 
                     ? `${record.first_name} ${record.middle_name || ''} ${record.last_name} ${record.suffix || ''}`.trim()
                     : record.full_name || record.resident_name || record.proprietor_name || record.employer_name || '');
      const address = record.address || record.resident_address || record.resident_full_address || record.business_address || record.employer_address || '';
      
      const residentKey = `${name}_${address}`.toLowerCase().trim();
      
      if (!seenResidents.has(residentKey)) {
        seenResidents.add(residentKey);
        // Create a unique ID for the table row that's consistent for the same person
        // Use a hash of the name and address to ensure consistency
        const consistentId = `resident_${btoa(residentKey).slice(0, 8)}`;
        uniqueResidents.push({
          ...record,
          display_id: consistentId
        });
      }
    }
    
    // Sort by name for better organization
    uniqueResidents.sort((a, b) => {
      const nameA = (a.name || 
                    (a.first_name && a.last_name 
                      ? `${a.first_name} ${a.middle_name || ''} ${a.last_name} ${a.suffix || ''}`.trim()
                      : a.full_name || a.resident_name || a.proprietor_name || a.employer_name || '')).toLowerCase();
      const nameB = (b.name || 
                    (b.first_name && b.last_name 
                      ? `${b.first_name} ${b.middle_name || ''} ${b.last_name} ${b.suffix || ''}`.trim()
                      : b.full_name || b.resident_name || b.proprietor_name || b.employer_name || '')).toLowerCase();
      return nameA.localeCompare(nameB);
    });
    
    return uniqueResidents;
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
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Welcome back, Staff! 👋</h2>
          <p className="text-gray-600">Here's what's happening in Barangay Kalusugan today.</p>
        </div>

        {/* Statistics Cards */}
        {!loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            <StatCard
              title="Total Population"
              value={stats.resident_details?.total || 0}
              icon="👥"
              color="border-l-blue-500"
              change="+12% from last month"
            />
            <StatCard
              title="Total Records"
              value={stats.total_records || 0}
              icon="📊"
              color="border-l-orange-500"
              change="+10% from last month"
            />
          </div>
        )}

        {/* Quick Actions */}
        <div className="mb-8">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
            <QuickActionCard
              title="New Resident Registration"
              description="Register new barangay residents"
              icon="👤"
              onClick={() => onNavigate('personal')}
            />
            <QuickActionCard
              title="Barangay Records"
              description="Record of Barangay Inhabitants"
              icon="📝"
              onClick={() => onNavigate('rbi')}
              color="bg-purple-50 hover:bg-purple-100"
            />
          </div>
        </div>

        {/* Resident List */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-semibold text-gray-900">Resident List</h3>
          <div className="flex gap-3">
            <form onSubmit={handleSearch} className="flex gap-2">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Search records..."
              />
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Search
              </button>
              {searchTerm && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
                >
                  Clear
                </button>
              )}
            </form>
          </div>
            </div>
          </div>

          <div className="p-6">
            {loading ? (
              <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <span className="ml-3 text-gray-600">Loading records...</span>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 font-semibold text-gray-900">Name</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-900">Address</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-900">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {getUniqueResidents().length > 0 ? (
                      getUniqueResidents().map((record, index) => {
                        // Extract and normalize data for display
                        const name = record.name || 
                                   (record.first_name && record.last_name 
                                     ? `${record.first_name} ${record.middle_name || ''} ${record.last_name} ${record.suffix || ''}`.trim()
                                     : record.full_name || record.resident_name || record.proprietor_name || record.employer_name || 'N/A');
                        
                        const address = record.address || record.resident_address || record.resident_full_address || record.business_address || record.employer_address || 'N/A';
                        
                        const age = record.age || record.resident_age || record.age || 'N/A';
                        
                        const phone = record.contact_no || record.phone_number || record.contact_number || 'N/A';

                        return (
                          <tr key={record.display_id || index} className="border-b border-gray-100 hover:bg-gray-50">
                            <td className="py-3 px-4 text-gray-900 font-medium">{name}</td>
                            <td className="py-3 px-4 text-gray-600">{address}</td>
                            <td className="py-3 px-4">
                              <button
                                onClick={() => handleSelectResident(record.id)}
                                className="px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                              >
                                View Resident Details
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan="5" className="py-12 px-4 text-center text-gray-500">
                          <div className="flex flex-col items-center">
                            <span className="text-4xl mb-2">📋</span>
                            <p>No records found</p>
                            <p className="text-sm text-gray-400 mt-1">New records will appear here</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* View Resident Details Modal */}
{showCertificateModal && selectedResident && (
          <div className="fixed inset-0 flex items-center justify-center z-50 transition-all duration-300">
            <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 backdrop-blur-sm p-6 w-full max-w-4xl mx-8 transform transition-all duration-300 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-6 border-b border-gray-200 pb-4">
                <div className="flex items-center gap-3">
                  <div className="bg-blue-600 text-white rounded-full p-2">
                    <span className="text-xl font-bold">👤</span>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900">Resident Details</h3>
                </div>
                  <button
                    onClick={() => {
                      setShowCertificateModal(false);
                      setSelectedResident(null);
                    }}
                    className="text-gray-400 hover:text-blue-600 transition-all duration-200 transform hover:scale-110"
                  >
                  <span className="text-3xl">&times;</span>
                </button>
              </div>

              <div className="mb-6 p-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl border border-blue-100">
                <h4 className="text-xl font-bold text-gray-900 mb-4">Resident Information:</h4>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-sm">
                  {/* Personal Details Fields */}
                  {selectedResident.record_type === 'personal' && (
                    <>
                      <div>
                        <span className="font-medium text-gray-700">Full Name:</span>
                        <p className="text-gray-600">
                          {selectedResident.full_name ||
                           (selectedResident.first_name && selectedResident.last_name
                             ? `${selectedResident.first_name} ${selectedResident.middle_name || ''} ${selectedResident.last_name} ${selectedResident.suffix || ''}`.trim()
                             : selectedResident.name || selectedResident.resident_name || selectedResident.proprietor_name || selectedResident.employer_name || 'N/A')}
                        </p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Address:</span>
                        <p className="text-gray-600">{selectedResident.address || selectedResident.resident_address || selectedResident.resident_full_address || selectedResident.business_address || selectedResident.employer_address || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Age:</span>
                        <p className="text-gray-600">{selectedResident.age || selectedResident.resident_age || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Civil Status:</span>
                        <p className="text-gray-600">{selectedResident.civil_status || selectedResident.resident_civil_status || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Gender:</span>
                        <p className="text-gray-600">{selectedResident.gender || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Occupation:</span>
                        <p className="text-gray-600">{selectedResident.occupation || selectedResident.resident_occupation || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Date of Birth:</span>
                        <p className="text-gray-600">{selectedResident.date_of_birth ? new Date(selectedResident.date_of_birth).toLocaleDateString() : 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Place of Birth:</span>
                        <p className="text-gray-600">{selectedResident.place_of_birth || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Citizenship:</span>
                        <p className="text-gray-600">{selectedResident.citizenship || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Religion:</span>
                        <p className="text-gray-600">{selectedResident.religion || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Registered Voter:</span>
                        <p className="text-gray-600">{selectedResident.registered_voter ? 'Yes' : 'No'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">PWD:</span>
                        <p className="text-gray-600">{selectedResident.pwd ? 'Yes' : 'No'}</p>
                      </div>
                    </>
                  )}

                  {/* Kasambahay Fields */}
                  {selectedResident.record_type === 'kasambahay' && (
                    <>
                      <div>
                        <span className="font-medium text-gray-700">Employer Name:</span>
                        <p className="text-gray-600">{selectedResident.employer_name || selectedResident.employer_full_name || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Employer Address:</span>
                        <p className="text-gray-600">{selectedResident.employer_address || selectedResident.employer_full_address || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Employer Contact:</span>
                        <p className="text-gray-600">{selectedResident.employer_contact || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Nature of Work:</span>
                        <p className="text-gray-600">{selectedResident.nature_of_work || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Employment Arrangement:</span>
                        <p className="text-gray-600">{selectedResident.employment_arrangement || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Monthly Salary:</span>
                        <p className="text-gray-600">{selectedResident.monthly_salary || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Employment Start Date:</span>
                        <p className="text-gray-600">{selectedResident.employment_start_date ? new Date(selectedResident.employment_start_date).toLocaleDateString() : 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Employment End Date:</span>
                        <p className="text-gray-600">{selectedResident.employment_end_date ? new Date(selectedResident.employment_end_date).toLocaleDateString() : 'N/A'}</p>
                      </div>
                    </>
                  )}

                  {/* Business Permit Fields */}
                  {selectedResident.record_type === 'business' && (
                    <>
                      <div>
                        <span className="font-medium text-gray-700">Proprietor Name:</span>
                        <p className="text-gray-600">{selectedResident.proprietor_name || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Business Name:</span>
                        <p className="text-gray-600">{selectedResident.business_name || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Business Address:</span>
                        <p className="text-gray-600">{selectedResident.business_address || selectedResident.business_full_address || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Business Type:</span>
                        <p className="text-gray-600">{selectedResident.business_type || selectedResident.business_nature || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Business Owner:</span>
                        <p className="text-gray-600">{selectedResident.business_owner || selectedResident.business_owner_name || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Date Received:</span>
                        <p className="text-gray-600">{selectedResident.date_received ? new Date(selectedResident.date_received).toLocaleDateString() : 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Valid Until:</span>
                        <p className="text-gray-600">{selectedResident.valid_until ? new Date(selectedResident.valid_until).toLocaleDateString() : 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Amount Paid:</span>
                        <p className="text-gray-600">{selectedResident.amount_paid || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">O.R. Number:</span>
                        <p className="text-gray-600">{selectedResident.or_number || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Received By:</span>
                        <p className="text-gray-600">{selectedResident.received_by || 'N/A'}</p>
                      </div>
                    </>
                  )}

                  {/* Barangay Inhabitants Fields */}
                  {selectedResident.record_type === 'rbi' && (
                    <>
                      <div>
                        <span className="font-medium text-gray-700">Full Name:</span>
                        <p className="text-gray-600">{selectedResident.name || selectedResident.full_name || selectedResident.resident_name || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Address:</span>
                        <p className="text-gray-600">{selectedResident.address || selectedResident.resident_address || selectedResident.resident_full_address || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Household No:</span>
                        <p className="text-gray-600">{selectedResident.household_no || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Household Head:</span>
                        <p className="text-gray-600">{selectedResident.household_head || selectedResident.head_of_household || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Relationship to Head:</span>
                        <p className="text-gray-600">{selectedResident.relationship_to_head || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Gender:</span>
                        <p className="text-gray-600">{selectedResident.gender || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Civil Status:</span>
                        <p className="text-gray-600">{selectedResident.civil_status || selectedResident.resident_civil_status || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Date of Birth:</span>
                        <p className="text-gray-600">{selectedResident.date_of_birth ? new Date(selectedResident.date_of_birth).toLocaleDateString() : 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Place of Birth:</span>
                        <p className="text-gray-600">{selectedResident.place_of_birth || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Citizenship:</span>
                        <p className="text-gray-600">{selectedResident.citizenship || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Religion:</span>
                        <p className="text-gray-600">{selectedResident.religion || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Occupation:</span>
                        <p className="text-gray-600">{selectedResident.occupation || selectedResident.resident_occupation || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Years Residing:</span>
                        <p className="text-gray-600">{selectedResident.years_residing || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Registered Voter:</span>
                        <p className="text-gray-600">{selectedResident.registered_voter || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Educational Attainment:</span>
                        <p className="text-gray-600">{selectedResident.educational_attainment || 'N/A'}</p>
                      </div>
                    </>
                  )}

                  {/* Show record type and ID for debugging */}
                  {/* Removed Record Type and Record ID sections as requested */}
                </div>
              </div>

              {/* Certificate Logs Section */}
              <div className="mb-6">
                <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-xl p-6 border border-green-200">
                  <div className="flex justify-between items-center mb-4">
                    <h4 className="text-xl font-bold text-gray-900">Certificate History</h4>
                    {logsLoading && (
                      <div className="flex items-center gap-2 text-gray-600">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                        <span className="text-sm">Loading logs...</span>
                      </div>
                    )}
                  </div>
                  
                  {certificateLogs.length > 0 ? (
                    <div className="space-y-3">
                      {certificateLogs.map((log, index) => (
                        <div key={index} className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-sm font-semibold text-gray-900">
                                  {log.certificate_type || log.type || 'Certificate'}
                                </span>
                                <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full font-medium">
                                  {log.purpose}
                                </span>
                              </div>
                              <p className="text-sm text-gray-600 mb-2">
                                Generated on {new Date(log.date_issued).toLocaleDateString()}
                              </p>
                              {log.generated_by && (
                                <p className="text-xs text-gray-500">
                                  Generated by: {log.generated_by}
                                </p>
                              )}
                            </div>
                            <div className="text-right">
                              <span className="text-xs text-gray-400">
                                ID: {log.id || 'N/A'}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-4">
                      <div className="text-4xl mb-2">📋</div>
                      <p className="text-gray-600">No certificate logs found for this resident</p>
                      <p className="text-xs text-gray-500 mt-1">Certificates will appear here when generated</p>
                    </div>
                  )}
                </div>
              </div> 

              <div className="space-y-3">
                <h4 className="text-lg font-bold text-gray-900 mb-2">Certificate & Purpose:</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <select
                    id="certificate-select"
                    className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 hover:shadow-md"
                  >
                    <option value="" disabled className="text-gray-500 text-sm">Select certificate</option>
                    <option value="indigency" className="text-gray-900 font-medium text-sm">Indigency</option>
                    <option value="residency" className="text-gray-900 font-medium text-sm">Residency</option>
                    <option value="employment" className="text-gray-900 font-medium text-sm">Employment</option>
                    <option value="business" className="text-gray-900 font-medium text-sm">Business Permit</option>
                    <option value="kasambahay" className="text-gray-900 font-medium text-sm">Kasambahay</option>
                  </select>

                  <select
                    id="purpose-select"
                    className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 hover:shadow-md"
                    defaultValue=""
                  >
                    <option value="" disabled className="text-gray-500 text-sm">Select purpose</option>
                    {/* Indigency certificate purposes */}
                    <optgroup label="Indigency" className="text-gray-900 font-medium text-sm">
                      <option value="medical-assistance" className="text-gray-700 text-sm">Medical assistance</option>
                      <option value="financial-assistance" className="text-gray-700 text-sm">Financial assistance</option>
                      <option value="pao" className="text-gray-700 text-sm">PAO</option>
                      <option value="medical-financial-assistance" className="text-gray-700 text-sm">Medical/financial assistance</option>
                      <option value="scholarship" className="text-gray-700 text-sm">Scholarship</option>
                      <option value="whatever-purpose" className="text-gray-700 text-sm">Whatever purpose</option>
                    </optgroup>
                    {/* Residency certificate purposes */}
                    <optgroup label="Residency" className="text-gray-900 font-medium text-sm">
                      <option value="social-welfare-assistance" className="text-gray-700 text-sm">Social welfare assistance</option>
                      <option value="social-pension-assistance" className="text-gray-700 text-sm">Social pension assistance</option>
                      <option value="loan" className="text-gray-700 text-sm">Loan</option>
                      <option value="employment" className="text-gray-700 text-sm">Employment</option>
                      <option value="bir-application" className="text-gray-700 text-sm">BIR application</option>
                      <option value="philhealth-application" className="text-gray-700 text-sm">PhilHealth application</option>
                      <option value="bail" className="text-gray-700 text-sm">BAIL</option>
                      <option value="postal-id" className="text-gray-700 text-sm">Postal ID</option>
                    </optgroup>
                    {/* QC Unified ID purposes */}
                    <optgroup label="QC ID" className="text-gray-900 font-medium text-sm">
                      <option value="qc-id-senior-citizen" className="text-gray-700 text-sm">Senior citizen</option>
                      <option value="qc-id-pwd" className="text-gray-700 text-sm">PWD</option>
                      <option value="qc-id" className="text-gray-700 text-sm">QC ID</option>
                    </optgroup>
                    {/* Other purposes */}
                    <optgroup label="Other" className="text-gray-900 font-medium text-sm">
                      <option value="whatever-purpose-general" className="text-gray-700 text-sm">Whatever purpose</option>
                    </optgroup>
                  </select>
                </div>

                {/* Business Permit Form Section */}
                {showCertificateForms && selectedCertificateType === 'business' && (
                  <>
                    <h2 className="flex items-center gap-3 mb-6 text-xl font-semibold">
                      🏢 Business Information
                    </h2>

                    {/* Application Type Section */}
                    <div className="bg-gray-50 p-4 rounded mb-6">
                      <div className="grid grid-cols-12 gap-4 items-end">
                        <div className="col-span-6 sm:col-span-4">
                          <label className="block text-sm font-medium mb-2">
                            Application type <span className="text-red-500">*</span>
                          </label>
                          <div className="flex gap-4">
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="radio"
                                name="applicationType"
                                id="applicationTypeNew"
                                value="NEW"
                                className="w-4 h-4"
                                defaultChecked
                                required
                              />
                              <span className="text-sm">NEW</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="radio"
                                name="applicationType"
                                id="applicationTypeOld"
                                value="OLD"
                                className="w-4 h-4"
                                required
                              />
                              <span className="text-sm">OLD</span>
                            </label>
                          </div>
                        </div>
                        <div className="col-span-6 sm:col-span-4">
                          <label className="block text-sm font-medium mb-2">
                            Date <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="date"
                            name="date"
                            className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                            required
                          />
                        </div>
                      </div>
                    </div>

                    {/* Business Information Section */}
                    <div className="mb-6">
                      <div className="flex items-center gap-2 mb-4">
                        <span className="text-blue-600 text-lg">◉</span>
                        <h3 className="font-semibold text-gray-800">Business Information</h3>
                      </div>
                      <div className="space-y-4 bg-gray-50 p-4 rounded">
                        <div>
                          <label className="block text-sm font-medium mb-2">
                            Name of Business <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            name="businessName"
                            className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">
                            Nature of Business <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            name="natureOfBusiness"
                            className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">
                            Name of Proprietor <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            name="proprietorName"
                            className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">
                            Address of Business <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            name="businessAddress"
                            className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                            required
                          />
                        </div>
                      </div>
                    </div>

                    {/* Registration Details Section */}
                    <div className="mb-6">
                      <div className="flex items-center gap-2 mb-4">
                        <span className="text-blue-600 text-lg">◉</span>
                        <h3 className="font-semibold text-gray-800">Registration Details</h3>
                      </div>
                      <div className="space-y-4 bg-gray-50 p-4 rounded">
                        <div>
                          <label className="block text-sm font-medium mb-2">
                            BRN Registration Number <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            name="brnNumber"
                            className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">
                            DTI Number <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            name="dtiNumber"
                            className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">
                            Mayor's Permit Number <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            name="mayorsPermitNumber"
                            className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                            required
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium mb-2">
                              Date Issued <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="date"
                              name="dateIssued"
                              className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                              required
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium mb-2">
                              Email Address <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="email"
                              name="emailAddress"
                              className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                              required
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">
                            Contact Number <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="tel"
                            name="contactNumber"
                            className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                            required
                          />
                        </div>
                      </div>
                    </div>

                    {/* Representation Information Section */}
                    <div className="mb-6">
                      <div className="flex items-center gap-2 mb-4">
                        <span className="text-blue-600 text-lg">◉</span>
                        <h3 className="font-semibold text-gray-800">Representation Information</h3>
                      </div>
                      <div className="space-y-4 bg-gray-50 p-4 rounded">
                        <div>
                          <label className="block text-sm font-medium mb-2">
                            Name Of Representative <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            name="representativeName"
                            className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">
                            Position <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            name="position"
                            className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                            required
                          />
                        </div>
                      </div>
                    </div>

                    {/* Payment Information Section */}
                    <div className="mb-6">
                      <div className="flex items-center gap-2 mb-4">
                        <span className="text-blue-600 text-lg">◉</span>
                        <h3 className="font-semibold text-gray-800">Payment Information</h3>
                      </div>
                      <div className="space-y-4 bg-gray-50 p-4 rounded">
                        <div>
                          <label className="block text-sm font-medium mb-2">
                            Amount Paid <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            name="amountPaid"
                            className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                            placeholder="0.00"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">
                            Date Paid <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="date"
                            name="datePaid"
                            className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">
                            O.R. Number <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            name="orNumber"
                            className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                            placeholder="Official Receipt Number"
                            required
                          />
                        </div>
                      </div>
                    </div>

                    {/* Privacy Consent */}
                    <div className="mb-6">
                      <label className="flex items-start gap-2">
                        <input
                          type="checkbox"
                          name="privacyConsent"
                          className="w-4 h-4 mt-1"
                          required
                        />
                        <span className="text-xs text-gray-700">
                          I here-seek and agree to the Data Privacy Statement and certify that all information provided is true, accurate, and complete.
                        </span>
                      </label>
                    </div>
                  </>
                )}

                {/* Kasambahay Form Section */}
                {showCertificateForms && selectedCertificateType === 'kasambahay' && (
                  <>
                    <h2 className="flex items-center gap-3 mb-6 text-xl font-semibold">
                      🧳 Work Information
                    </h2>

                    <div className="mb-6">
                      <label className="block text-sm mb-2">
                        Name of Employer <span className="text-red-500">*</span>
                      </label>
                      <input name="employer_name" type="text" className="w-full p-3 border border-gray-300 rounded-md" required />
                    </div>

                    <div className="mb-6">
                      <label className="block text-sm mb-2">
                        Employer Address <span className="text-red-500">*</span>
                      </label>
                      <input name="employer_address" type="text" className="w-full p-3 border border-gray-300 rounded-md" required />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
                      <div>
                        <label className="block text-sm mb-2">
                          Monthly Salary <span className="text-red-500">*</span>
                        </label>
                        <select name="monthly_salary" className="w-full p-3 border border-gray-300 rounded-md" required>
                          <option value="">Select Salary Range</option>
                          <option value="5000-10000">₱5,000 - ₱10,000</option>
                          <option value="10000-15000">₱10,000 - ₱15,000</option>
                          <option value="15000-25000">₱15,000 - ₱25,000</option>
                          <option value="25000+">₱25,000+</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm mb-2">
                          Nature of Work <span className="text-red-500">*</span>
                        </label>
                        <select name="nature_of_work" className="w-full p-3 border border-gray-300 rounded-md" required>
                          <option value="">Select Nature of Work</option>
                          <option value="housekeeping">Housekeeping</option>
                          <option value="cooking">Cooking</option>
                          <option value="childcare">Childcare</option>
                          <option value="gardening">Gardening</option>
                          <option value="driving">Driving</option>
                          <option value="other">Other</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm mb-2">
                          Employment Arrangement <span className="text-red-500">*</span>
                        </label>
                        <select name="employment_arrangement" className="w-full p-3 border border-gray-300 rounded-md" required>
                          <option value="">Select Arrangement</option>
                          <option value="live-in">Live-in</option>
                          <option value="live-out">Live-out</option>
                          <option value="part-time">Part-time</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-10">
                      <div>
                        <label className="block text-sm mb-2">
                          SSS No. <span className="text-red-500">*</span>
                        </label>
                        <input name="sss_no" type="text" placeholder="00-0000000-0" className="w-full p-3 border border-gray-300 rounded-md" required />
                      </div>
                      <div>
                        <label className="block text-sm mb-2">
                          PAG-IBIG No. <span className="text-red-500">*</span>
                        </label>
                        <input name="pagibig_no" type="text" placeholder="0000-0000-0000" className="w-full p-3 border border-gray-300 rounded-md" required />
                      </div>
                      <div>
                        <label className="block text-sm mb-2">
                          PhilHealth No. <span className="text-red-500">*</span>
                        </label>
                        <input name="philhealth_no" type="text" placeholder="00-000000000-0" className="w-full p-3 border border-gray-300 rounded-md" required />
                      </div>
                    </div>

                    <h2 className="flex items-center gap-3 mb-6 text-lg font-semibold">
                      👪 Family Information
                    </h2>

                    <div className="mb-6">
                      <label className="block text-sm mb-2">
                        Name of Spouse <span className="text-red-500">*</span>
                      </label>
                      <input name="spouse_name" type="text" className="w-full p-3 border border-gray-300 rounded-md" />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
                      <div>
                        <label className="block text-sm mb-2">
                          Father's Name <span className="text-red-500">*</span>
                        </label>
                        <input name="father_name" type="text" className="w-full p-3 border border-gray-300 rounded-md" required />
                      </div>
                      <div>
                        <label className="block text-sm mb-2">
                          Father's Address <span className="text-red-500">*</span>
                        </label>
                        <input name="father_address" type="text" className="w-full p-3 border border-gray-300 rounded-md" required />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-10">
                      <div>
                        <label className="block text-sm mb-2">
                          Mother's Name <span className="text-red-500">*</span>
                        </label>
                        <input name="mother_name" type="text" className="w-full p-3 border border-gray-300 rounded-md" required />
                      </div>
                      <div>
                        <label className="block text-sm mb-2">
                          Mother's Address <span className="text-red-500">*</span>
                        </label>
                        <input name="mother_address" type="text" className="w-full p-3 border border-gray-300 rounded-md" required />
                      </div>
                    </div>

                    <h2 className="flex items-center gap-3 mb-6 text-lg font-semibold">
                      🚨 Emergency Contact
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-10">
                      <div>
                        <label className="block text-sm mb-2">
                          Contact Person <span className="text-red-500">*</span>
                        </label>
                        <input name="emergency_contact_person" type="text" className="w-full p-3 border border-gray-300 rounded-md" required />
                      </div>
                      <div>
                        <label className="block text-sm mb-2">
                          Contact No. <span className="text-red-500">*</span>
                        </label>
                        <input name="emergency_contact_no" type="tel" className="w-full p-3 border border-gray-300 rounded-md" required />
                      </div>
                    </div>

                    <h2 className="flex items-center gap-3 mb-6 text-lg font-semibold">
                      📄 Contract Documents
                    </h2>
                    <div className="border-2 border-dashed border-gray-400 p-10 text-center text-gray-600 rounded-lg mb-8">
                      Click to upload Documents<br />or drag and drop
                    </div>

                    <div className="mb-8">
                      <label className="flex items-center gap-2">
                        <input type="checkbox" name="kasambahay_agree_terms" required /> I agree to the Terms and Conditions
                      </label>
                    </div>
                  </>
                )}

                {/* Final Generate Certificate Button - Only show when forms are displayed */}
                {showCertificateForms && (
                  <div className="mt-6 pt-4 border-t border-gray-200">
                    <div className="flex gap-3">
                      <button
                        onClick={() => {
                          setShowCertificateForms(false);
                          setSelectedCertificateType('');
                        }}
                        className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg font-medium"
                      >
                        Back to Selection
                      </button>
                      <button
                        onClick={() => {
                          // Get selected purpose from the dropdown
                          const purposeSelect = document.getElementById('purpose-select');
                          const selectedPurpose = purposeSelect ? purposeSelect.value : '';
                          
                          if (selectedPurpose && selectedCertificateType) {
                            handleGenerateCertificate(selectedCertificateType);
                          } else {
                            toast.error('Please select both certificate and purpose');
                          }
                        }}
                        className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg font-medium"
                      >
                        Generate Certificate
                      </button>
                    </div>
                  </div>
                )}

                {/* Initial Generate Certificate Button - Only show when forms are not displayed */}
                {!showCertificateForms && (
                  <>
                    <div className="text-xs text-gray-500 mt-1">
                      Select certificate and purpose, then click Generate Certificate.
                    </div>

                    <div className="mt-6 pt-4 border-t border-gray-200">
                      <div className="flex gap-3">
                        <button
                          onClick={() => {
                            setShowCertificateModal(false);
                            setSelectedResident(null);
                            setShowCertificateForms(false);
                            setSelectedCertificateType('');
                          }}
                          className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg font-medium"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => {
                            // Get selected purpose from the dropdown
                            const purposeSelect = document.getElementById('purpose-select');
                            const selectedPurpose = purposeSelect ? purposeSelect.value : '';
                            const certificateSelect = document.getElementById('certificate-select');
                            const selectedCertificate = certificateSelect ? certificateSelect.value : '';
                            
                            if (selectedPurpose && selectedCertificate) {
                              // Set the selected certificate type and show the forms
                              setSelectedCertificateType(selectedCertificate);
                              setShowCertificateForms(true);
                            } else {
                              toast.error('Please select both certificate and purpose');
                            }
                          }}
                          className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium"
                        >
                          Generate Certificate
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default Dashboard;