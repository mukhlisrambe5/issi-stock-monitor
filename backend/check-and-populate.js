import axios from 'axios';

async function checkAndPopulateData() {
    const baseUrl = 'http://localhost:5001/api';
    
    try {
        console.log('🔍 Checking current data...');
        
        // 1. Cek signals
        const signalsResponse = await axios.get(`${baseUrl}/signals`);
        console.log(`📊 Current signals: ${signalsResponse.data.length}`);
        
        if (signalsResponse.data.length === 0) {
            console.log('❌ No signals found! Triggering scan...');
            
            // 2. Trigger scan
            console.log('🚀 Starting real-time scan...');
            const scanResponse = await axios.post(`${baseUrl}/scan-realtime-signals`);
            console.log('✅ Scan initiated:', scanResponse.data);
            
            // 3. Wait and check again
            console.log('⏳ Waiting 30 seconds for scan to complete...');
            await new Promise(resolve => setTimeout(resolve, 30000));
            
            const newSignalsResponse = await axios.get(`${baseUrl}/signals`);
            console.log(`📊 New signals count: ${newSignalsResponse.data.length}`);
            
            if (newSignalsResponse.data.length > 0) {
                console.log('🎉 Data populated successfully!');
                newSignalsResponse.data.slice(0, 5).forEach((signal, index) => {
                    console.log(`${index + 1}. ${signal.ticker} - ${signal.recommendation} (Score: ${signal.score})`);
                });
            } else {
                console.log('⚠️  Still no data. Check server logs for issues.');
            }
        } else {
            console.log('✅ Data already exists!');
            signalsResponse.data.slice(0, 5).forEach((signal, index) => {
                console.log(`${index + 1}. ${signal.ticker} - ${signal.recommendation} (Score: ${signal.score})`);
            });
        }
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        if (error.code === 'ECONNREFUSED') {
            console.log('💡 Server not running! Please start backend server first.');
        }
    }
}

checkAndPopulateData();