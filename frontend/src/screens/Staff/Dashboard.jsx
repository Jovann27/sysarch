import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { authenticatedGet, authenticatedPost } from '../../utils/api';

const Dashboard = ({ onNavigate, onLogout }) => {
  const [records, setRecords] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all');
  const [selectedResident, setSelectedResident] = useState(null);
  const [showCertificateModal, setShowCertificateModal] = useState(false);
  const [certificateLogs, setCertificateLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);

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

const fetchRecords = async (search = '', limit = 50) => {
  try {
    const params = { search, limit };
    const result = await authenticatedGet('/api/records', params);
    if (result.success) {
      setRecords(result.data);
      if (search) {
        toast.success('Records loaded successfully');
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

  const handleFilter = (filterValue) => {
    setFilter(filterValue);
  };

const handleSelectResident = async (residentId) => {
  try {
    setLoading(true);

    // Extract the actual ID from the prefixed ID (e.g., "personal-9" -> "9")
    const actualId = residentId.split('-')[1];
    const type = residentId.split('-')[0];

    let apiUrl;
    if (type === 'personal') {
      apiUrl = `/api/records/personal/${actualId}`;
    } else if (type === 'kasambahay') {
      apiUrl = `/api/records/kasambahay/${actualId}`;
    } else if (type === 'rbi') {
      apiUrl = `/api/records/rbi/${actualId}`;
    } else if (type === 'business') {
      apiUrl = `/api/records/business/${actualId}`;
    } else {
      throw new Error('Invalid record type');
    }

    const result = await authenticatedGet(apiUrl);

    if (result.success) {
      // Ensure we have all the data properly structured
      const residentData = {
        ...result.data,
        // Add any missing fields that might be needed for certificates
        id: actualId,
        record_type: type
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
      const certificateData = prepareCertificateData(selectedResident, certificateType, selectedPurpose);

      console.log('Passing complete resident data to certificate form:', certificateData);

      setShowCertificateModal(false);

      // Navigate to the appropriate certificate form with the resident data
      if (certificateType === 'indigency') {
        onNavigate('certificate-of-indigency', certificateData);
      } else if (certificateType === 'residency') {
        onNavigate('certificate-residency', certificateData);
      } else if (certificateType === 'employment') {
        onNavigate('certificate-of-employment', certificateData);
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

      // Additional fields that might be needed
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

  // Filter records based on selected filter
  const getFilteredRecords = () => {
    if (filter === 'all') return records;

    const typeMapping = {
      'personal': 'Personal Details',
      'business': 'Business Permit',
      'kasambahay': 'Kasambahay',
      'rbi': 'Barangay Inhabitants Record'
    };

    const targetType = typeMapping[filter];
    return records.filter(record => record.type === targetType);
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <StatCard
              title="Total Residents"
              value={stats.personal_details?.total || 0}
              icon="👥"
              color="border-l-blue-500"
              change="+12% from last month"
            />
            <StatCard
              title="Business Permits"
              value={stats.kasambahay?.total || 0}
              icon="💼"
              color="border-l-green-500"
              change="+8% from last month"
            />
            <StatCard
              title="Barangay Records"
              value={stats.barangay_inhabitants?.total || 0}
              icon="📋"
              color="border-l-purple-500"
              change="+15% from last month"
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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
            {/* Test Data Flow Button */}
            <QuickActionCard
              title="Test Data Flow"
              description="Test certificate data passing"
              icon="🧪"
              onClick={() => {
                // Create test data to simulate resident selection
                const testData = {
                  first_name: 'Juan',
                  middle_name: 'Dela',
                  last_name: 'Cruz',
                  suffix: '',
                  full_name: 'Juan Dela Cruz',
                  address: '123 Main St, Barangay Kalusugan, Quezon City',
                  age: 35,
                  civil_status: 'Married',
                  date_of_birth: '1989-05-15',
                  gender: 'Male',
                  occupation: 'Teacher',
                  citizenship: 'Filipino',
                  religion: 'Catholic',
                  purpose: 'Employment',
                  certificate_type: 'employment'
                };
                onNavigate('data-test', testData);
              }}
              color="bg-green-50 hover:bg-green-100"
            />
          </div>
        </div>

        {/* Recent Records */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-semibold text-gray-900">Recent Records</h3>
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
            <select
              value={filter}
              onChange={(e) => handleFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Types</option>
              <option value="personal">Personal Details</option>
              <option value="business">Business Permit</option>
              <option value="kasambahay">Kasambahay</option>
              <option value="rbi">Barangay Records</option>
            </select>
            <button
              onClick={() => onNavigate('certificate-logs')}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              Certificate Logs
            </button>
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
                      <th className="text-left py-3 px-4 font-semibold text-gray-900">Type</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-900">Date Issued</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-900">Status</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-900">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {getFilteredRecords().length > 0 ? (
                      getFilteredRecords().slice(0, 10).map((record, index) => (
                        <tr key={record.id || index} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-3 px-4 text-gray-900 font-medium">{record.name}</td>
                          <td className="py-3 px-4 text-gray-600">{record.address}</td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              record.type === 'Personal Details' ? 'bg-blue-100 text-blue-800' :
                              record.type === 'Kasambahay' ? 'bg-green-100 text-green-800' :
                              'bg-purple-100 text-purple-800'
                            }`}>
                              {record.type}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-gray-600">
                            {new Date(record.date_issued).toLocaleDateString()}
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">
                              Active
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <button
                              onClick={() => handleSelectResident(record.id)}
                              className="px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                            >
                              View Resident Details
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="6" className="py-12 px-4 text-center text-gray-500">
                          <div className="flex flex-col items-center">
                            <span className="text-4xl mb-2">📋</span>
                            <p>No {filter === 'all' ? '' : filter.replace('-', ' ')} records found</p>
                            <p className="text-sm text-gray-400 mt-1">
                              {filter === 'all' ? 'New records will appear here' : 'Try selecting a different filter'}
                            </p>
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
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 transition-all duration-300">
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
                    defaultValue=""
                  >
                    <option value="" disabled className="text-gray-500 text-sm">Select certificate</option>
                    <option value="indigency" className="text-gray-900 font-medium text-sm">Indigency</option>
                    <option value="residency" className="text-gray-900 font-medium text-sm">Residency</option>
                    <option value="employment" className="text-gray-900 font-medium text-sm">Employment</option>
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

                <div className="text-xs text-gray-500 mt-1">
                  Select certificate and purpose, then click Generate Certificate.
                </div>

                <div className="mt-6 pt-4 border-t border-gray-200">
                  <div className="flex gap-3">
                    <button
                      onClick={() => {
                        setShowCertificateModal(false);
                        setSelectedResident(null);
                      }}
                      className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg font-medium"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => {
                        // Trigger certificate generation with the selected options
                        const purposeSelect = document.getElementById('purpose-select');
                        const selectedPurpose = purposeSelect ? purposeSelect.value : '';
                        const certificateSelect = document.getElementById('certificate-select');
                        const selectedCertificate = certificateSelect ? certificateSelect.value : '';
                        
                        if (selectedPurpose && selectedCertificate) {
                          handleGenerateCertificate(selectedCertificate);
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
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default Dashboard;