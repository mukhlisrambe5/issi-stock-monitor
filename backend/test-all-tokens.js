import axios from 'axios';

// Coba beberapa format berbeda dari screenshot
const possibleTokens = [
    '0YWP1Z2s4xTNjQvq8ekED1zsAsoonKsBXKJW4',
    'oYWP1Z2s4xTNjQvq8ekED1zsAsoonKsBXKJW4', // original
    '0YWP1Z2s4xTNjQvq8ekED1zsAsoonKsBXKJW4', // dengan 0
    'DYWPlZ2s4xTNjQvq8ekED1zsAsoonKsBXKJW4', // mungkin D?
];

async function testAllTokens() {
    for (let i = 0; i < possibleTokens.length; i++) {
        const token = possibleTokens[i];
        console.log(`🧪 Testing token ${i + 1}: ${token.substring(0, 10)}...`);
        
        try {
            const params = new URLSearchParams();
            params.append('token', token);

            const response = await axios.post('https://api.fonnte.com/device', params, {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded'
                }
            });
            
            if (response.data.status === true) {
                console.log(`✅ Token valid! ${token}`);
                console.log('Response:', JSON.stringify(response.data, null, 2));
                break;
            } else {
                console.log(`❌ Token invalid: ${response.data.reason}`);
            }
            
        } catch (error) {
            console.log(`❌ Error: ${error.response?.data || error.message}`);
        }
    }
}

testAllTokens();