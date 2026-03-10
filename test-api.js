#!/usr/bin/env node

// Test script to verify local API functionality before deployment
import fetch from 'node-fetch';

const API_BASE = 'http://localhost:8000';

async function testAPI() {
  console.log('🔍 Testing Local API...\n');

  try {
    // Test 1: Health check
    console.log('1. Testing health endpoint...');
    const healthRes = await fetch(`${API_BASE}/health`);
    const healthData = await healthRes.json();
    console.log('✅ Health check:', healthData.status);

    // Test 2: Get all clinics
    console.log('\n2. Testing GET /api/clinics...');
    const clinicsRes = await fetch(`${API_BASE}/api/clinics`);
    const clinicsData = await clinicsRes.json();
    console.log('✅ Clinics fetched:', clinicsData.count, 'clinics');

    if (clinicsData.data && clinicsData.data.length > 0) {
      const firstClinic = clinicsData.data[0];
      const clinicId = firstClinic._id;
      console.log('📋 First clinic ID:', clinicId);

      // Test 3: Update a clinic (if exists)
      console.log('\n3. Testing PUT /api/clinics/:id...');
      const updatePayload = {
        clinic_name: firstClinic.clinic_name,
        address: firstClinic.address,
        timezone: firstClinic.timezone || 'Europe/London',
        parsedHours: firstClinic.parsedHours || {}
      };

      const updateRes = await fetch(`${API_BASE}/api/clinics/${clinicId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatePayload)
      });

      const updateData = await updateRes.json();

      if (updateRes.ok && updateData.success) {
        console.log('✅ Clinic update successful');
      } else {
        console.log('❌ Clinic update failed:', updateData.error);
      }
    }

    console.log('\n🎉 API test completed successfully!');

  } catch (error) {
    console.error('❌ API test failed:', error.message);
    process.exit(1);
  }
}

// Run the test
testAPI();
