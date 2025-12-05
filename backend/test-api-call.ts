import axios from 'axios';

async function testApiCall() {
  try {
    // First login
    console.log('🔐 Logging in...\n');
    const loginResponse = await axios.post('http://localhost:5000/api/v1/auth/login', {
      email: 'test@example.com',
      password: 'Test123!@#',
    });

    const accessToken = loginResponse.data.data.tokens.accessToken;
    console.log('✅ Login successful!');
    console.log('   Token:', accessToken.substring(0, 50) + '...\n');

    // Test categories endpoint
    console.log('📦 Testing /api/v1/categories...');
    const categoriesResponse = await axios.get('http://localhost:5000/api/v1/categories', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    console.log('✅ Categories:', categoriesResponse.data);
    console.log('');

    // Test products endpoint
    console.log('📦 Testing /api/v1/products...');
    const productsResponse = await axios.get('http://localhost:5000/api/v1/products?page=1&limit=10', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    console.log('✅ Products:', productsResponse.data);
    console.log('');

    // Test orders endpoint
    console.log('📦 Testing /api/v1/orders...');
    const ordersResponse = await axios.get('http://localhost:5000/api/v1/orders?page=1&limit=5', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    console.log('✅ Orders:', ordersResponse.data);

  } catch (error: any) {
    console.error('❌ Error:', error.response?.data || error.message);
  }
}

testApiCall();
