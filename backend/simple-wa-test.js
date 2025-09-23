import axios from 'axios';

// Data ADES yang disediakan user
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

// Fungsi untuk mengirim WhatsApp
async function sendWhatsApp() {
    try {
        console.log('🚀 Mengirim pesan WhatsApp...');
        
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

        const params = new URLSearchParams();
        params.append('target', '6281370919725');
        params.append('message', message);
        params.append('token', '62kbhTGCcpYqLkX5uEtV');

        const response = await axios.post('https://api.fonnte.com/send', params, {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        });

        console.log('✅ WhatsApp berhasil dikirim!');
        console.log('Response:', JSON.stringify(response.data, null, 2));
        
    } catch (error) {
        console.error('❌ Error mengirim WhatsApp:', error.response?.data || error.message);
    }
}

// Jalankan test
sendWhatsApp();