import React from 'react';

// Simple test component to verify data structure
const DataTest = ({ formData }) => {
  return (
    <div style={{ padding: '20px', border: '1px solid #ccc', margin: '10px' }}>
      <h3>Data Test Component</h3>
      <pre>{JSON.stringify(formData, null, 2)}</pre>
      
      <div style={{ marginTop: '20px' }}>
        <h4>Required Fields Check:</h4>
        <ul>
          <li>first_name: {formData?.first_name || 'MISSING'}</li>
          <li>middle_name: {formData?.middle_name || 'MISSING'}</li>
          <li>last_name: {formData?.last_name || 'MISSING'}</li>
          <li>address: {formData?.address || 'MISSING'}</li>
          <li>age: {formData?.age || 'MISSING'}</li>
          <li>civil_status: {formData?.civil_status || 'MISSING'}</li>
          <li>purpose: {formData?.purpose || 'MISSING'}</li>
        </ul>
      </div>
    </div>
  );
};

export default DataTest;