import axios from 'axios';

// Test device status dulu
async function checkDeviceStatus() {
    console.log('🔍 Mengecek status device Fonnte...');
    
    try {
        const response = await axios.post('https://api.fonnte.com/device', {
            token: '62kbhTGCcpYqLkX5uEtV'
        });
        
        console.log('✅ Device Status Response:');
        console.log(JSON.stringify(response.data, null, 2));
        
    } catch (error) {
        console.log('❌ Error checking device status:');
        console.log(error.response?.data || error.message);
    }
}

// Test dengan URLSearchParams untuk device check
async function checkDeviceStatusAlt() {
    console.log('🔍 Mengecek status device dengan URLSearchParams...');
    
    try {
        const params = new URLSearchParams();
        params.append('token', '62kbhTGCcpYqLkX5uEtV');

        const response = await axios.post('https://api.fonnte.com/device', params, {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        });
        
        console.log('✅ Device Status (Alt) Response:');
        console.log(JSON.stringify(response.data, null, 2));
        
    } catch (error) {
        console.log('❌ Error checking device status (alt):');
        console.log(error.response?.data || error.message);
    }
}

// Jalankan test
async function runTests() {
    await checkDeviceStatus();
    console.log('\n' + '='.repeat(50) + '\n');
    await checkDeviceStatusAlt();
}

runTests();