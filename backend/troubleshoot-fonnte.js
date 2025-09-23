import axios from 'axios';

async function troubleshootFonnte() {
    const token = '62kbhTGCcpYqLkX5uEtV';
    
    console.log('🔧 TROUBLESHOOTING FONNTE CONNECTION');
    console.log('=' .repeat(50));
    
    // 1. Cek device status detail
    console.log('\n1️⃣ Checking device status...');
    try {
        const deviceResponse = await axios.post('https://api.fonnte.com/device', {}, {
            headers: { 
                'Authorization': token,
                'Content-Type': 'application/json'
            }
        });
        
        const device = deviceResponse.data;
        console.log(`📱 Device: ${device.device}`);
        console.log(`🔗 Status: ${device.device_status}`);
        console.log(`📊 Messages sent: ${device.messages}`);
        console.log(`📦 Package: ${device.package}`);
        console.log(`💰 Quota: ${device.quota}`);
        console.log(`📅 Expired: ${device.expired}`);
        
        if (device.device_status !== 'connect') {
            console.log('❌ MASALAH: Device tidak connect!');
            console.log('💡 Solusi: Buka https://console.fonnte.com dan klik "Connect"');
            return;
        }
        
    } catch (error) {
        console.log('❌ Error cek device:', error.response?.data || error.message);
        return;
    }
    
    // 2. Test dengan message yang sangat sederhana
    console.log('\n2️⃣ Sending very simple test message...');
    try {
        const timestamp = new Date().toLocaleTimeString('id-ID');
        const simpleMessage = `Halo! Test ${timestamp}`;
        
        const response = await axios.post('https://api.fonnte.com/send', {
            target: '6281370919725',
            message: simpleMessage
        }, {
            headers: { 
                'Authorization': token,
                'Content-Type': 'application/json'
            }
        });
        
        console.log(`✅ Response status: ${response.data.status}`);
        console.log(`📝 Message: "${simpleMessage}"`);
        console.log(`🆔 Message ID: ${response.data.id?.[0]}`);
        console.log(`📊 Remaining quota: ${response.data.quota?.['6281370919725']?.remaining}`);
        
    } catch (error) {
        console.log('❌ Error send message:', error.response?.data || error.message);
    }
    
    // 3. Saran troubleshooting
    console.log('\n3️⃣ TROUBLESHOOTING STEPS:');
    console.log('🔍 1. Buka https://console.fonnte.com');
    console.log('📱 2. Klik tab "Device" → pastikan status "Connected"');
    console.log('📋 3. Klik tab "Message History" → cek pesan terkirim');
    console.log('🔄 4. Jika perlu, klik "Disconnect" lalu "Connect" ulang');
    console.log('⏰ 5. Tunggu 2-5 menit untuk delay pengiriman');
    console.log('📞 6. Pastikan WhatsApp di HP Anda aktif dan online');
    
    console.log('\n💡 KEMUNGKINAN PENYEBAB:');
    console.log('• WhatsApp Web session expired');
    console.log('• Fonnte server delay');
    console.log('• WhatsApp filtering pesan bot');
    console.log('• Network connectivity issue');
}

troubleshootFonnte();