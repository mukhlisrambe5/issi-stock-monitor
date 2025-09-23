import axios from 'axios';

// Test beberapa format token yang berbeda
const testSignal = {
    ticker: 'ADES.JK',
    signal: 'SELL',
    riskProfile: 'STANDAR',
    entryPrice: 13300,
    stopLoss: 13832,
    stopLossPercent: 4.0,
    score: 18,
    atrPercent: 2.77,
    cmf: -0.193,
    obvSlope: -5450
};

const message = `🚨 *TRADING SIGNAL* 🚨

📊 *Saham*: ${testSignal.ticker}
📈 *Signal*: ${testSignal.signal}
🎯 *Risk Profile*: ${testSignal.riskProfile}

💰 *Entry Price*: Rp ${testSignal.entryPrice.toLocaleString()}
🛑 *Stop Loss*: Rp ${testSignal.stopLoss.toLocaleString()} (${testSignal.stopLossPercent}%)
⭐ *Score*: ${testSignal.score}/100

📊 *Technical Analysis*:
• ATR: ${testSignal.atrPercent}%
• CMF: ${testSignal.cmf}
• OBV Slope: ${testSignal.obvSlope}

⚠️ *Disclaimer*: Trading memiliki risiko. Lakukan analisis sendiri sebelum mengambil keputusan.`;

// Test 1: Token di body
async function testMethod1() {
    console.log('🧪 Test 1: Token di body...');
    try {
        const response = await axios.post('https://api.fonnte.com/send', {
            target: '6281370919725',
            message: message,
            token: 'oYWP1Z2s4xTNjQvq8ekED1zsAsoonKsBXKJW4'
        });
        console.log('✅ Method 1 berhasil:', response.data);
    } catch (error) {
        console.log('❌ Method 1 gagal:', error.response?.data || error.message);
    }
}

// Test 2: URLSearchParams dengan token di body  
async function testMethod2() {
    console.log('🧪 Test 2: URLSearchParams dengan token di body...');
    try {
        const params = new URLSearchParams();
        params.append('target', '6281370919725');
        params.append('message', message);
        params.append('token', 'oYWP1Z2s4xTNjQvq8ekED1zsAsoonKsBXKJW4');

        const response = await axios.post('https://api.fonnte.com/send', params, {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        });
        console.log('✅ Method 2 berhasil:', response.data);
    } catch (error) {
        console.log('❌ Method 2 gagal:', error.response?.data || error.message);
    }
}

// Test 3: Pakai endpoint yang berbeda
async function testMethod3() {
    console.log('🧪 Test 3: Endpoint alternatif...');
    try {
        const response = await axios.post('https://api.fonnte.com/send-wa', {
            target: '6281370919725',
            message: message,
            token: 'oYWP1Z2s4xTNjQvq8ekED1zsAsoonKsBXKJW4'
        });
        console.log('✅ Method 3 berhasil:', response.data);
    } catch (error) {
        console.log('❌ Method 3 gagal:', error.response?.data || error.message);
    }
}

// Jalankan semua test
async function runAllTests() {
    await testMethod1();
    await testMethod2();
    await testMethod3();
}

runAllTests();