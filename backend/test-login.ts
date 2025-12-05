import axios from 'axios';
import { JWTUtil } from './src/utils/jwt.util';

async function testLogin() {
  try {
    console.log('🔐 Testing login...\n');
    
    const response = await axios.post('http://localhost:5000/api/v1/auth/login', {
      email: 'test@example.com',
      password: 'Test123!@#',
    });

    console.log('✅ Login successful!');
    console.log('\n📦 Response data:');
    console.log(JSON.stringify(response.data, null, 2));
    
    const accessToken = response.data.data.tokens.accessToken;
    console.log('\n🔍 Decoded Access Token:');
    const decoded = JWTUtil.decode(accessToken);
    console.log(JSON.stringify(decoded, null, 2));
    
    if (decoded?.storeId) {
      console.log('\n✅ storeId is present in token:', decoded.storeId);
    } else {
      console.log('\n❌ storeId is MISSING from token!');
    }
  } catch (error: any) {
    console.error('❌ Login failed:', error.response?.data || error.message);
  }
}

testLogin();
