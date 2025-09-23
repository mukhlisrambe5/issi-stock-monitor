import axios from 'axios';

async function checkDeviceAndSendSimple() {
    const token = '62kbhTGCcpYqLkX5uEtV';
    
    // 1. Cek status device dulu
    console.log('🔍 Mengecek status device...');
    try {
        const deviceResponse = await axios.post('https://api.fonnte.com/device', {}, {
            headers: { 
                'Authorization': token,
                'Content-Type': 'application/json'
            }
        });
        
        console.log('📱 Device Status:');
        console.log(JSON.stringify(deviceResponse.data, null, 2));
        
        if (deviceResponse.data.device_status === 'disconnect') {
            console.log('❌ Device status: DISCONNECT');
            console.log('💡 Saran: Pastikan WhatsApp Web masih login di dashboard Fonnte');
            return;
        }
        
    } catch (error) {
        console.log('❌ Error cek device:', error.response?.data || error.message);
        return;
    }
    
    // 2. Test dengan pesan sederhana
    console.log('\n🧪 Mengirim pesan test sederhana...');
    try {
        const testMessage = 'Test dari ISSI Stock Monitor - ' + new Date().toLocaleTimeString();
        
        const response = await axios.post('https://api.fonnte.com/send', {
            target: '6281370919725',
            message: testMessage
        }, {
            headers: { 
                'Authorization': token,
                'Content-Type': 'application/json'
            }
        });
        
        console.log('✅ Response:', JSON.stringify(response.data, null, 2));
        
        if (response.data.status === true) {
            console.log('\n🎉 Pesan berhasil dikirim ke antrian!');
            console.log(`📱 Cek WhatsApp di nomor: +62 813-7091-9725`);
            console.log(`⏰ Message ID: ${response.data.id?.[0]}`);
            console.log(`📊 Quota remaining: ${response.data.quota?.['6281370919725']?.remaining}`);
        }
        
    } catch (error) {
        console.log('❌ Error kirim pesan:', error.response?.data || error.message);
    }
}

checkDeviceAndSendSimple();