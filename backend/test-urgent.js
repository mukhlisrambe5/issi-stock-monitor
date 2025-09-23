import axios from 'axios';

async function testDifferentFormats() {
    const token = '62kbhTGCcpYqLkX5uEtV';
    const message = 'Test URGENT - Konfirmasi penerimaan pesan ini ke developer';
    
    // Test format nomor yang berbeda
    const phoneFormats = [
        '6281370919725',    // current format
        '081370919725',     // without country code
        '+6281370919725',   // with plus sign
    ];
    
    for (let i = 0; i < phoneFormats.length; i++) {
        const phone = phoneFormats[i];
        console.log(`\n🧪 Test ${i + 1}: Format nomor "${phone}"`);
        
        try {
            const response = await axios.post('https://api.fonnte.com/send', {
                target: phone,
                message: `${message} - Format: ${phone}`
            }, {
                headers: { 
                    'Authorization': token,
                    'Content-Type': 'application/json'
                }
            });
            
            console.log(`✅ Status: ${response.data.status}`);
            console.log(`📝 Detail: ${response.data.detail}`);
            console.log(`🆔 ID: ${response.data.id?.[0]}`);
            
        } catch (error) {
            console.log(`❌ Error: ${error.response?.data?.detail || error.message}`);
        }
    }
    
    console.log('\n📱 Cek WhatsApp Anda sekarang!');
    console.log('⏰ Tunggu 1-2 menit jika belum masuk');
}

testDifferentFormats();