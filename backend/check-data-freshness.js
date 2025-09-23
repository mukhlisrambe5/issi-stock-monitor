import axios from 'axios';
import moment from 'moment-timezone';

async function checkDataFreshness() {
    console.log('🕐 CHECKING DATA FRESHNESS - Yahoo Finance API');
    console.log('=' .repeat(60));
    
    const currentTime = moment().tz('Asia/Jakarta');
    console.log(`⏰ Current Time (WIB): ${currentTime.format('YYYY-MM-DD HH:mm:ss')}`);
    console.log(`📅 Today: ${currentTime.format('dddd, DD MMMM YYYY')}`);
    
    // Sample beberapa saham populer untuk test
    const testStocks = ['BBCA.JK', 'BBRI.JK', 'BMRI.JK', 'TLKM.JK', 'ASII.JK'];
    
    try {
        console.log('\n📊 Testing Yahoo Finance Data Freshness...\n');
        
        for (const ticker of testStocks) {
            console.log(`🔍 Checking ${ticker}:`);
            
            // Test via our API
            try {
                const response = await axios.get(`http://localhost:5001/api/quotes/${ticker}`);
                const data = response.data;
                
                if (data) {
                    const lastUpdate = moment(data.regularMarketTime * 1000).tz('Asia/Jakarta');
                    const timeDiff = currentTime.diff(lastUpdate, 'minutes');
                    
                    console.log(`  📈 Price: ${data.regularMarketPrice}`);
                    console.log(`  📊 Volume: ${data.regularMarketVolume?.toLocaleString()}`);
                    console.log(`  🕐 Last Update: ${lastUpdate.format('YYYY-MM-DD HH:mm:ss WIB')}`);
                    console.log(`  ⏳ Data Age: ${timeDiff} minutes ago`);
                    
                    // Check if data is fresh (within trading hours)
                    const isMarketHours = currentTime.hour() >= 9 && currentTime.hour() < 16;
                    const isFresh = timeDiff < 60; // Less than 1 hour old
                    
                    if (isMarketHours && isFresh) {
                        console.log(`  ✅ Data is FRESH (updated within last hour)`);
                    } else if (!isMarketHours) {
                        console.log(`  ⏰ Market closed - showing last trading session data`);
                    } else {
                        console.log(`  ⚠️  Data might be stale (${timeDiff} minutes old)`);
                    }
                } else {
                    console.log(`  ❌ No data available`);
                }
                
            } catch (error) {
                console.log(`  ❌ Error: ${error.message}`);
            }
            
            console.log(''); // Empty line
        }
        
        // Check market status
        console.log('\n📈 MARKET STATUS CHECK:');
        const now = currentTime.hour() * 100 + currentTime.minute();
        const morningStart = 900;  // 09:00
        const morningEnd = 1200;   // 12:00  
        const afternoonStart = 1330; // 13:30
        const afternoonEnd = 1500;   // 15:00
        
        let marketStatus = '';
        if ((now >= morningStart && now <= morningEnd) || (now >= afternoonStart && now <= afternoonEnd)) {
            marketStatus = '🟢 MARKET OPEN - Data should be real-time';
        } else if (now < morningStart) {
            marketStatus = '🔴 PRE-MARKET - Showing previous day close';
        } else if (now > morningEnd && now < afternoonStart) {
            marketStatus = '🟡 MARKET BREAK - Showing morning session close';
        } else {
            marketStatus = '🔴 POST-MARKET - Showing closing prices';
        }
        
        console.log(`  ${marketStatus}`);
        console.log(`  🕐 Current Time: ${currentTime.format('HH:mm')} WIB`);
        
    } catch (error) {
        console.error('❌ Error checking data freshness:', error.message);
        
        if (error.code === 'ECONNREFUSED') {
            console.log('\n💡 Backend server not running!');
            console.log('   Please start: npm run dev');
        }
    }
}

checkDataFreshness();