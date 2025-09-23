import axios from 'axios';

// Test dengan berbagai endpoint dan format yang mungkin
const token = '62kbhTGCcpYqLkX5uEtV';

async function testDifferentFormats() {
    console.log('🧪 Testing different Fonnte API formats...\n');
    
    // Format 1: JSON body dengan token
    console.log('1. Testing JSON format...');
    try {
        const response = await axios.post('https://api.fonnte.com/device', {
            token: token
        }, {
            headers: { 'Content-Type': 'application/json' }
        });
        console.log('✅ JSON format success:', response.data);
    } catch (error) {
        console.log('❌ JSON format failed:', error.response?.data || error.message);
    }
    
    // Format 2: Form data
    console.log('\n2. Testing form-data format...');
    try {
        const params = new URLSearchParams();
        params.append('token', token);
        
        const response = await axios.post('https://api.fonnte.com/device', params, {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
        });
        console.log('✅ Form-data format success:', response.data);
    } catch (error) {
        console.log('❌ Form-data format failed:', error.response?.data || error.message);
    }
    
    // Format 3: Header Authorization
    console.log('\n3. Testing header authorization...');
    try {
        const response = await axios.post('https://api.fonnte.com/device', {}, {
            headers: { 
                'Authorization': token,
                'Content-Type': 'application/json'
            }
        });
        console.log('✅ Header auth success:', response.data);
    } catch (error) {
        console.log('❌ Header auth failed:', error.response?.data || error.message);
    }
    
    // Format 4: Test dengan endpoint send langsung
    console.log('\n4. Testing send endpoint directly...');
    try {
        const params = new URLSearchParams();
        params.append('token', token);
        params.append('target', '6281370919725');
        params.append('message', 'Test message');
        
        const response = await axios.post('https://api.fonnte.com/send', params, {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
        });
        console.log('✅ Send endpoint success:', response.data);
    } catch (error) {
        console.log('❌ Send endpoint failed:', error.response?.data || error.message);
    }
    
    // Format 5: Test dengan query parameter  
    console.log('\n5. Testing query parameter...');
    try {
        const response = await axios.get(`https://api.fonnte.com/device?token=${token}`);
        console.log('✅ Query param success:', response.data);
    } catch (error) {
        console.log('❌ Query param failed:', error.response?.data || error.message);
    }
}

testDifferentFormats();