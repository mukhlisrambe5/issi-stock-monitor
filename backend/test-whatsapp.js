import axios from 'axios';

// Data ADES dari user
const adesData = {
  ticker: 'ADES.JK',
  signalType: 'SELL',
  riskProfile: 'STANDAR',
  pattern: 'Distribusi Panjang + Stagnan',
  entryPrice: 13300,
  stopLoss: 13832,
  takeProfitMin: 12635, // 5% dari entry
  takeProfitMax: 11704, // 12% dari entry
  score: 18,
  atrPct: 2.77,
  cmf: -0.193,
  obvSlope: -5450,
  timestamp: '23/09/2025 11:27'
};

// Format pesan seperti di notificationService
function formatMessage(signal) {
  const slPercent = ((signal.entryPrice - signal.stopLoss) / signal.entryPrice * 100).toFixed(1);
  const tpMinPercent = Math.abs((signal.takeProfitMin - signal.entryPrice) / signal.entryPrice * 100).toFixed(1);
  const tpMaxPercent = Math.abs((signal.takeProfitMax - signal.entryPrice) / signal.entryPrice * 100).toFixed(1);

  let message = `[ISSI][${signal.riskProfile}] ${signal.ticker} ${signal.timestamp} WIB\n`;
  message += `Sinyal: ${signal.pattern} | Status: Distribusi | Rekomendasi: ${signal.signalType}\n`;
  message += `Entry: ${signal.entryPrice.toLocaleString('id-ID')} | SL: ${signal.stopLoss.toLocaleString('id-ID')}/${slPercent}% | TP: ${tpMinPercent}%-${tpMaxPercent}%\n`;
  message += `Score: ${signal.score}/100\n`;
  message += `Indikator: ATR%≈${signal.atrPct} | CMF≈${signal.cmf} | OBV slope≈${signal.obvSlope}`;

  return message;
}

// Test kirim WhatsApp
async function testWhatsApp() {
  const message = formatMessage(adesData);
  console.log('📱 Pesan yang akan dikirim:');
  console.log('='.repeat(50));
  console.log(message);
  console.log('='.repeat(50));

  const fonteToken = '62kbhTGCcpYqLkX5uEtV';
  const targetNumber = '6281370919725';

  try {
    console.log('\n🚀 Mengirim pesan ke WhatsApp...');
    
    const response = await axios.post('https://api.fonnte.com/send', {
      target: targetNumber,
      message: message,
      countryCode: '62'
    }, {
      headers: {
        'Authorization': fonteToken,
        'Content-Type': 'application/json'
      }
    });

    console.log('✅ Berhasil kirim WhatsApp!');
    console.log('Response:', response.data);
    
  } catch (error) {
    console.error('❌ Gagal kirim WhatsApp:');
    console.error('Error:', error.response?.data || error.message);
  }
}

// Jalankan test
testWhatsApp();