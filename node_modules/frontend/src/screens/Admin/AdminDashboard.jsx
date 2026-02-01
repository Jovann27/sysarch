import React, { useState, useEffect } from "react";
import { toast } from 'react-toastify';
import BusinessPermitCertificate from "./admincertificates/BusinessPermitCertificate";
import Logo from "../../assets/kalusugan.png";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  LineChart,
  Line,
} from "recharts";

export default function AdminDashboard({ onLogout, onNavigate }) {
  const [stats, setStats] = useState({});
  const [monthlyStats, setMonthlyStats] = useState([]);
  const [demographics, setDemographics] = useState({});
  const [distributionMeta, setDistributionMeta] = useState(null);
  const [timePeriod, setTimePeriod] = useState("This year");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchStats();
    fetchMonthlyStats();
    fetchDemographics();
  }, [timePeriod]);

  // Add error handling for missing data
  useEffect(() => {
    if (Object.keys(stats).length === 0 && !loading) {
      toast.warning('No statistics data available');
    }
  }, [stats, loading]);

  const fetchStats = async () => {
    if (loading) return; // Prevent multiple simultaneous calls

    setLoading(true);
    try {
      const response = await fetch('http://localhost:3001/api/stats', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      const data = await response.json();
      if (data.success) {
        setStats(data.data);
        toast.success('Statistics loaded successfully');
      } else {
        toast.error('Failed to load statistics');
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
      toast.error('Error fetching statistics');
    } finally {
      setLoading(false);
    }
  };

  const fetchMonthlyStats = async () => {
    try {
      const currentYear = new Date().getFullYear();
      const response = await fetch(`http://localhost:3001/api/monthly-stats?year=${currentYear}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      const data = await response.json();
      if (data.success) {
        setMonthlyStats(data.data);
      }
    } catch (error) {
      console.error('Error fetching monthly stats:', error);
    }
  };

  const fetchDemographics = async () => {
    try {
      const response = await fetch('http://localhost:3001/api/distribution-stats', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      const data = await response.json();
      if (data.success) {
        // Warn if distributions don't sum to total population and save meta for UI
        if (data.meta && data.meta.valid_distributions === false) {
          toast.warn(`Distribution totals don't match total population. Mismatches: ${JSON.stringify(data.meta.mismatches)}`);
        }
        setDistributionMeta(data.meta || null);

        // Transform the API response to match frontend expectations and ensure numeric counts
        const transformedData = {
          gender: data.data.gender_distribution?.map(item => ({
            name: item.gender,
            count: Number(item.count) || 0
          })) || [],
          age: data.data.age_distribution?.map(item => ({ ...item, count: Number(item.count) || 0 })) || [],
          religion: data.data.religion_distribution?.map(item => ({
            name: item.religion,
            count: Number(item.count) || 0
          })) || [],
          civil_status: data.data.civil_status_distribution?.map(item => ({
            civil_status: item.civil_status,
            count: Number(item.count) || 0
          })) || []
        };
        setDemographics(transformedData);
      }
    } catch (error) {
      console.error('Error fetching demographics:', error);
    }
  };

  // Prepare data for charts from actual monthly database stats
  const documentStats = monthlyStats.length > 0 ? monthlyStats.map(stat => ({
    month: stat.month,
    value: stat.total
  })) : [
    { month: 'JAN', value: 0 },
    { month: 'FEB', value: 0 },
    { month: 'MAR', value: 0 },
    { month: 'APR', value: 0 },
    { month: 'MAY', value: 0 },
    { month: 'JUN', value: 0 },
    { month: 'JUL', value: 0 },
    { month: 'AUG', value: 0 },
    { month: 'SEP', value: 0 },
    { month: 'OCT', value: 0 },
    { month: 'NOV', value: 0 },
    { month: 'DEC', value: 0 }
  ];

  // Determine Y-axis ticks dynamically, but use 0,5,10,15,20 for small totals
  const documentMax = documentStats.reduce((m, s) => Math.max(m, s.value || 0), 0);
  let yTicks = [];
  if (documentMax <= 20) {
    yTicks = [0,5,10,15,20];
  } else {
    const step = Math.ceil(documentMax / 4);
    yTicks = [0, step, step * 2, step * 3, Math.ceil(documentMax)];
  }

  const totalPopulation = stats.resident_details?.total || 0;
  const voterCount = stats.resident_details?.voter_count || 0;
  const nonVoterCount = totalPopulation - voterCount;

  // Use employment data from API response (ensure sum to 100)
  const employedPercent = Number(stats.employment_rate?.employment_percentage) || 0;
  const unemployedPercent = 100 - employedPercent;
  const employmentData = [
    { name: 'Employed', value: employedPercent },
    { name: 'Unemployed', value: unemployedPercent }
  ];

  // Calculate PWD data from barangay inhabitants stats
  const pwdData = [
    { name: 'PWD Residents', value: Math.round((stats.barangay_inhabitants?.pwd_count || 0) / Math.max(stats.barangay_inhabitants?.total || 1, 1) * 100) },
    { name: 'Non-PWD', value: Math.round(((stats.barangay_inhabitants?.total || 0) - (stats.barangay_inhabitants?.pwd_count || 0)) / Math.max(stats.barangay_inhabitants?.total || 1, 1) * 100) }
  ];

  // Prepare sectoral groups data using residents table counts only
  const sectoralGroupsData = [
    {
      group_name: 'Kasambahay Workers',
      description: 'Domestic workers registered in the barangay',
      count: stats.barangay_inhabitants?.kasambahay_count || 0
    },
    {
      group_name: 'Senior Citizens',
      description: 'Residents aged 60 and above',
      count: stats.barangay_inhabitants?.senior_citizen_count || 0
    },
    {
      group_name: 'PWD Residents',
      description: 'Persons with disabilities registered in the barangay',
      count: stats.barangay_inhabitants?.pwd_count || 0
    }
  ];

  const handleBackupData = async () => {
    try {
      toast.info('Preparing backup data...');

      const response = await fetch('/api/backup-data', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `barangay-backup-${new Date().toISOString().split('T')[0]}.xlsx`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        toast.success('Backup data downloaded successfully');
      } else {
        const errorData = await response.json().catch(() => ({}));
        toast.error(errorData.message || 'Failed to create backup');
      }
    } catch (error) {
      console.error('Error creating backup:', error);
      toast.error(`Error creating backup data: ${error.message}`);
    }
  };

  const COLORS = ['#0066CC', '#E8E8E8'];
  const SECTORAL_COLORS = ['#4A90E2', '#FFB300', '#F06292', '#7C5FD8', '#2E7D32', '#FF8A65'];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* NAVBAR */}
      <header className="bg-white/80 backdrop-blur-md px-8 py-4 flex justify-between items-center shadow-lg border-b border-white/20 sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg">
            <img src={Logo} alt="Barangay Logo" className="w-8 h-8 object-contain" />
          </div>
          <div>
            <h1 className="font-bold text-xl text-gray-800 tracking-tight">Barangay Kulusugan</h1>
            <p className="text-xs text-gray-500">Administration Dashboard</p>
          </div>
        </div>

        <nav className="flex gap-6 text-gray-600">
          <button className="font-semibold text-blue-600 border-b-2 border-blue-600 pb-1 transition-all duration-200 hover:scale-105" onClick={() => onNavigate('admin-dashboard')}>
            Dashboard
          </button>
          <button className="text-gray-600 hover:text-blue-600 transition-all duration-200 hover:scale-105" onClick={() => onNavigate('barangay-inhabitants-list')}>
            Records
          </button>
          <button className="text-gray-600 hover:text-blue-600 transition-all duration-200 hover:scale-105" onClick={() => onNavigate('certificate-logs')}>
            Certificate Logs
          </button>
          <button className="text-gray-600 hover:text-blue-600 transition-all duration-200 hover:scale-105" onClick={() => onNavigate('manage-users')}>
            User Management
          </button>
        </nav>

        <div className="flex items-center gap-4 bg-white rounded-full px-4 py-2 shadow-md">
          <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
          <span className="text-sm font-medium text-gray-700">Admin User</span>
          <button onClick={onLogout} className="text-red-500 hover:text-red-700 transition-colors duration-200 p-2 rounded-full hover:bg-red-50">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>
      </header>

      {/* MAIN */}
      <main className="p-6">
        {/* HEADER */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h2 className="text-3xl font-bold text-gray-800 mb-1">Community Dashboard</h2>
              <p className="text-sm text-gray-600">Real-time statistics and demographic insights</p>
            </div>
            
            <div className="flex gap-3 items-center">
              <div className="relative group">
                <select
                  value={timePeriod}
                  onChange={(e) => setTimePeriod(e.target.value)}
                  className="appearance-none bg-white border border-gray-200 px-3 py-2 rounded-lg text-sm font-medium text-gray-700 shadow-sm hover:shadow-md transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent pr-8"
                >
                  <option>This year</option>
                  <option>Last year</option>
                  <option>This month</option>
                  <option>Last month</option>
                </select>
                <div className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none">
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>

              <button
                onClick={handleBackupData}
                className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 py-2 rounded-lg font-medium shadow-sm hover:shadow-md transform hover:-translate-y-0.5 transition-all duration-200 flex items-center gap-2 group"
              >
                <div className="w-4 h-4 bg-white/20 rounded-full flex items-center justify-center group-hover:bg-white/30 transition-colors">
                  💾
                </div>
                <span className="text-sm">Backup</span>
              </button>
            </div>
          </div>

          {/* Quick Stats Row */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-4 rounded-xl shadow-md transform hover:scale-105 transition-all duration-300">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-100 text-xs font-medium">Total Population</p>
                  <p className="text-xl font-bold mt-1">{totalPopulation.toLocaleString()}</p>
                </div>
                <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                  </svg>
                </div>
              </div>
              <div className="mt-3 flex gap-3 text-xs text-blue-100">
                <span>Voters: {voterCount.toLocaleString()}</span>
                <span>Non-Voters: {nonVoterCount.toLocaleString()}</span>
              </div>
            </div>

            <div className="bg-gradient-to-br from-green-500 to-emerald-600 text-white p-4 rounded-xl shadow-md transform hover:scale-105 transition-all duration-300">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-green-100 text-xs font-medium">Total Certificates</p>
                  <p className="text-xl font-bold mt-1">{stats.total_records || 0}</p>
                </div>
                <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
              </div>
              <div className="mt-3 flex gap-3 text-xs text-green-100">
                <span>Business: {stats.business_permits?.total || 0}</span>
                <span>Personal: {Math.max(0, (stats.total_records || 0) - (stats.business_permits?.total || 0))}</span>
                <span>Kasambahay: 0</span>
              </div>
            </div>

            <div className="bg-gradient-to-br from-purple-500 to-violet-600 text-white p-4 rounded-xl shadow-md transform hover:scale-105 transition-all duration-300">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-purple-100 text-xs font-medium">Employment Rate</p>
                  <p className="text-xl font-bold mt-1">{employmentData[0]?.value || 0}%</p>
                </div>

              <div className="flex items-center gap-3">
                <div className="w-20 h-12" style={{ minWidth: 0, minHeight: 48 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={employmentData}
                        innerRadius={15}
                        outerRadius={20}
                        dataKey="value"
                        startAngle={90}
                        endAngle={-270}
                      >
                        {employmentData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={index === 0 ? '#7c3aed' : '#10b981'} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="text-xs text-purple-100">
                  <div>Employed: {employmentData[0].value}%</div>
                  <div>Unemployed: {employmentData[1].value}%</div>
                </div>
              </div>
            </div>
              <div className="mt-3 flex gap-3 text-xs text-purple-100">
                <span>Employed: {employmentData[0]?.value || 0}%</span>
                <span>Unemployed: {employmentData[1]?.value || 0}%</span>
              </div>
            </div>

          </div>
        </div>

        {/* DEMOGRAPHIC INSIGHTS SECTION */}
        {distributionMeta && distributionMeta.valid_distributions === false && (
          <div className="mb-4 p-3 rounded-md bg-yellow-50 border-l-4 border-yellow-400 text-yellow-800">
            <div className="flex items-start justify-between">
              <div>
                <div className="font-semibold">Data mismatch detected</div>
                <div className="text-sm mt-1">Distribution totals do not match total population (<strong>{distributionMeta.total_population}</strong>).</div>
                <div className="text-xs mt-2">
                  <div className={distributionMeta.mismatches.age !== 0 ? 'text-red-700 font-semibold' : 'text-green-700'}>Age mismatch: {Math.abs(distributionMeta.mismatches.age)}</div>
                  <div className={distributionMeta.mismatches.religion !== 0 ? 'text-red-700 font-semibold' : 'text-green-700'}>Religion mismatch: {Math.abs(distributionMeta.mismatches.religion)}</div>
                  <div className={distributionMeta.mismatches.gender !== 0 ? 'text-red-700 font-semibold' : 'text-green-700'}>Gender mismatch: {Math.abs(distributionMeta.mismatches.gender)}</div>
                  <div className={distributionMeta.mismatches.civil_status !== 0 ? 'text-red-700 font-semibold' : 'text-green-700'}>Civil status mismatch: {Math.abs(distributionMeta.mismatches.civil_status)}</div>
                </div>
              </div>
              <div className="flex flex-col items-end gap-2">
                <button onClick={fetchDemographics} className="text-sm text-yellow-800 hover:underline">Refresh</button>
                <button onClick={() => setDistributionMeta(null)} className="text-sm text-yellow-700 hover:underline">Dismiss</button>
              </div>
            </div>
          </div>
        )}
        <div className="grid grid-cols-3 gap-4 mb-6">
          {/* Gender Distribution */}
          <div className="bg-white p-4 rounded-xl shadow-md border border-gray-100 hover:shadow-lg transition-all duration-300">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-semibold text-gray-800">Gender Distribution</h3>
              <div className="flex gap-1">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                <div className="w-2 h-2 bg-pink-400 rounded-full"></div>
              </div>
            </div>
            <div className="w-full h-52" style={{ minWidth: 0, minHeight: 208 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={demographics.gender || []}
                    cx="50%"
                    cy="50%"
                    innerRadius={25}
                    outerRadius={45}
                    dataKey="count"
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}
                  >
                    {demographics.gender?.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index === 0 ? '#3B82F6' : index === 1 ? '#F472B6' : '#F59E0B'} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [value, 'Count']} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {(demographics.gender || []).map((item, idx) => (
                <div key={idx} className="flex items-center justify-between p-1 bg-gray-50 rounded-md">
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: idx === 0 ? '#3B82F6' : '#F472B6' }}
                    ></div>
                    <span className="font-medium text-gray-700 text-xs">{item.name}</span>
                  </div>
                  <strong className="text-sm font-bold">{item.count.toLocaleString()}</strong>
                </div>
              ))}
            </div>
          </div>

          {/* Age Distribution */}
          <div className="bg-white p-4 rounded-xl shadow-md border border-gray-100 hover:shadow-lg transition-all duration-300">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-semibold text-gray-800">Age Distribution</h3>
              <div className="w-6 h-6 bg-gradient-to-r from-purple-500 to-violet-600 rounded-full flex items-center justify-center">
                <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
            <div className="w-full h-52" style={{ minWidth: 0, minHeight: 208 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={demographics.age || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                  <XAxis 
                    dataKey="age_group" 
                    angle={-45} 
                    textAnchor="end" 
                    height={60} 
                    fontSize={9}
                    tick={{ fill: '#6b7280' }}
                    axisLine={{ stroke: '#e5e7eb' }}
                  />
                  <YAxis 
                    fontSize={9}
                    tick={{ fill: '#6b7280' }}
                    axisLine={{ stroke: '#e5e7eb' }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#ffffff',
                      border: '1px solid #e5e7eb',
                      borderRadius: '6px'
                    }}
                  />
                  <Bar 
                    dataKey="count" 
                    fill="url(#gradientAge)"
                    radius={[3, 3, 0, 0]}
                  />
                  <defs>
                    <linearGradient id="gradientAge" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8b5cf6" />
                      <stop offset="100%" stopColor="#7c3aed" />
                    </linearGradient>
                  </defs>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-1">
              {(demographics.age || []).map((item, idx) => (
                <div key={idx} className="flex justify-between items-center p-1 bg-gradient-to-r from-purple-50 to-violet-50 rounded-md">
                  <span className="text-xs font-medium text-gray-700">{item.age_group}</span>
                  <strong className="text-sm font-bold text-purple-700">{item.count.toLocaleString()}</strong>
                </div>
              ))}
            </div>
          </div>

          {/* Religion Distribution */}
          <div className="bg-white p-4 rounded-xl shadow-md border border-gray-100 hover:shadow-lg transition-all duration-300">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-semibold text-gray-800">Religious Affiliation</h3>
              <div className="w-6 h-6 bg-gradient-to-r from-amber-500 to-orange-600 rounded-full flex items-center justify-center">
                <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              </div>
            </div>
            <div className="w-full h-52" style={{ minWidth: 0, minHeight: 208 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={demographics.religion || []}
                    cx="50%"
                    cy="50%"
                    innerRadius={20}
                    outerRadius={40}
                    dataKey="count"
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}
                  >
                    {demographics.religion?.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={`hsl(${index * 45}, 70%, 50%)`} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [value, 'Count']} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-3 max-h-24 overflow-y-auto space-y-1">
              {(demographics.religion || []).map((item, idx) => (
                <div key={idx} className="flex items-center justify-between p-1 bg-gray-50 rounded-md hover:bg-gray-100 transition-colors">
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: `hsl(${idx * 45}, 70%, 50%)` }}
                    ></div>
                    <span className="font-medium text-gray-700 text-xs">{item.name}</span>
                  </div>
                  <strong className="text-sm font-bold">{item.count.toLocaleString()}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* DOCUMENT ANALYTICS & CIVIL STATUS SECTION */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          {/* Monthly Document Trends */}
          <div className="bg-white p-4 rounded-xl shadow-md border border-gray-100 hover:shadow-lg transition-all duration-300">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-semibold text-gray-800">Monthly Document Trends</h3>
              <div className="flex items-center gap-2 text-xs text-gray-600">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                <span>Applications per month</span>
              </div>
            </div>
            <div className="w-full h-60" style={{ minWidth: 0, minHeight: 240 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={documentStats}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                  <XAxis 
                    dataKey="month" 
                    fontSize={10} 
                    tick={{ fill: '#6b7280' }}
                    axisLine={{ stroke: '#e5e7eb' }}
                    tickLine={{ stroke: '#e5e7eb' }}
                  />
                  <YAxis 
                    ticks={yTicks}
                    fontSize={10} 
                    tick={{ fill: '#6b7280' }}
                    axisLine={{ stroke: '#e5e7eb' }}
                    tickLine={{ stroke: '#e5e7eb' }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#ffffff',
                      border: '1px solid #e5e7eb',
                      borderRadius: '6px',
                      boxShadow: '0 2px 4px -1px rgba(0, 0, 0, 0.1)'
                    }}
                    labelStyle={{ color: '#374151', fontWeight: 'bold' }}
                  />
                  <Bar 
                    dataKey="value" 
                    fill="url(#gradientBar)"
                    radius={[6, 6, 0, 0]}
                    stroke="#1f2937"
                    strokeWidth={1}
                  />
                  <defs>
                    <linearGradient id="gradientBar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3b82f6" />
                      <stop offset="100%" stopColor="#1d4ed8" />
                    </linearGradient>
                  </defs>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-3 flex justify-between text-xs text-gray-600">
              <span>Total: {documentStats.reduce((sum, item) => sum + item.value, 0)}</span>
              <span className="font-medium text-blue-600">Peak: {documentStats.reduce((prev, current) => (prev.value > current.value) ? prev : current, {month: 'N/A', value: 0}).month}</span>
            </div>
          </div>

          {/* Civil Status Distribution */}
          <div className="bg-white p-4 rounded-xl shadow-md border border-gray-100 hover:shadow-lg transition-all duration-300">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-semibold text-gray-800">Civil Status Distribution</h3>
              <div className="w-6 h-6 bg-gradient-to-r from-green-500 to-emerald-600 rounded-full flex items-center justify-center">
                <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="w-full h-52" style={{ minWidth: 0, minHeight: 208 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={demographics.civil_status || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                    <XAxis 
                      dataKey="civil_status" 
                      angle={-45} 
                      textAnchor="end" 
                      height={60} 
                      fontSize={9}
                      tick={{ fill: '#6b7280' }}
                      axisLine={{ stroke: '#e5e7eb' }}
                    />
                    <YAxis 
                      fontSize={9}
                      tick={{ fill: '#6b7280' }}
                      axisLine={{ stroke: '#e5e7eb' }}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#ffffff',
                        border: '1px solid #e5e7eb',
                        borderRadius: '6px'
                      }}
                    />
                    <Bar 
                      dataKey="count" 
                      fill="url(#gradientCivil)"
                      radius={[3, 3, 0, 0]}
                    />
                    <defs>
                      <linearGradient id="gradientCivil" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10b981" />
                        <stop offset="100%" stopColor="#059669" />
                      </linearGradient>
                    </defs>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2">
                {(demographics.civil_status || []).map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 bg-gradient-to-r from-green-50 to-emerald-50 rounded-md">
                    <div>
                      <div className="font-semibold text-green-800 text-sm">{item.civil_status}</div>
                      <div className="text-xs text-green-600 capitalize">{item.civil_status.toLowerCase()} status</div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-green-800">{item.count.toLocaleString()}</div>
                      <div className="text-xs text-green-600">
                        {Math.round((item.count / (demographics.civil_status?.reduce((sum, item) => sum + item.count, 0) || 1)) * 100)}%
                      </div>
                    </div>
                  </div>
                ))}              </div>
            </div>
          </div>
        </div>

        {/* SECTORAL GROUPS SECTION */}
        <div className="grid grid-cols-1 gap-4">
          {/* Sectoral Groups Distribution */}
          <div className="bg-white p-4 rounded-xl shadow-md border border-gray-100 hover:shadow-lg transition-all duration-300">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-base font-semibold text-gray-800">Sectoral Groups Distribution</h3>
                <p className="text-xs text-gray-600">Vulnerable and special sector groups</p>
              </div>
              <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="w-full h-64" style={{ minWidth: 0, minHeight: 256 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={sectoralGroupsData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(1)}%`}
                      outerRadius={80}
                      innerRadius={30}
                      fill="#8884d8"
                      dataKey="count"
                    >
                      {sectoralGroupsData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={SECTORAL_COLORS[index % SECTORAL_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [value, 'Count']} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {sectoralGroupsData.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 rounded-md hover:bg-gray-100 transition-all duration-300 group">
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-3 h-3 rounded-full shadow-sm group-hover:scale-110 transition-transform"
                        style={{ backgroundColor: SECTORAL_COLORS[idx % SECTORAL_COLORS.length] }}
                      ></div>
                      <div>
                        <div className="font-semibold text-gray-800 text-sm">{item.group_name}</div>
                        <div className="text-xs text-gray-600">{item.description}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-gray-800 group-hover:text-blue-600 transition-colors">
                        {item.count.toLocaleString()}
                      </div>
                      <div className="text-xs text-gray-500">
                        {Math.round((item.count / Math.max(totalPopulation, 1)) * 100)}%
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}