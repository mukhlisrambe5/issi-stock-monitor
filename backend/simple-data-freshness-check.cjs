const yfinance = require('yahoo-finance2').default;
const moment = require('moment-timezone');

// Sample stocks to check
const testStocks = ['BBCA.JK', 'BBRI.JK', 'BMRI.JK', 'TLKM.JK', 'ASII.JK'];

async function checkDataFreshness() {
    console.log('\n=== YAHOO FINANCE DATA FRESHNESS CHECK ===\n');
    
    const currentTime = moment().tz('Asia/Jakarta');
    console.log(`Current Indonesian Time (WIB): ${currentTime.format('YYYY-MM-DD HH:mm:ss')}`);
    
    // Check market hours
    const currentHour = currentTime.hour();
    const currentMinute = currentTime.minute();
    const isWeekday = currentTime.weekday() < 5; // 0-6, Monday is 0
    
    let marketStatus = 'CLOSED';
    if (isWeekday) {
        if ((currentHour === 9 && currentMinute >= 0) || 
            (currentHour >= 10 && currentHour < 12)) {
            marketStatus = 'OPEN - Morning Session';
        } else if (currentHour === 12 && currentMinute < 30) {
            marketStatus = 'BREAK - Lunch Break';
        } else if ((currentHour === 13 && currentMinute >= 30) || 
                   (currentHour >= 14 && currentHour < 15)) {
            marketStatus = 'OPEN - Afternoon Session';
        } else if (currentHour === 15 && currentMinute === 0) {
            marketStatus = 'JUST CLOSED';
        }
    }
    
    console.log(`Market Status: ${marketStatus}`);
    console.log(`Day of Week: ${currentTime.format('dddd')}`);
    console.log('\n--- STOCK DATA FRESHNESS ---\n');
    
    for (const symbol of testStocks) {
        try {
            console.log(`Checking ${symbol}...`);
            
            // Get current quote
            const quote = await yfinance.quote(symbol);
            
            if (quote && quote.regularMarketTime) {
                // Handle different timestamp formats
                let dataTime;
                if (typeof quote.regularMarketTime === 'number') {
                    // If it's already a unix timestamp
                    dataTime = moment.unix(quote.regularMarketTime).tz('Asia/Jakarta');
                } else if (quote.regularMarketTime instanceof Date) {
                    // If it's a Date object
                    dataTime = moment(quote.regularMarketTime).tz('Asia/Jakarta');
                } else {
                    // Try to parse as is
                    dataTime = moment(quote.regularMarketTime).tz('Asia/Jakarta');
                }
                
                const dataAge = currentTime.diff(dataTime, 'minutes');
                
                console.log(`  Current Price: ${quote.regularMarketPrice || 'N/A'}`);
                console.log(`  Data Timestamp: ${dataTime.format('YYYY-MM-DD HH:mm:ss')} WIB`);
                console.log(`  Data Age: ${dataAge} minutes old`);
                console.log(`  Raw timestamp: ${quote.regularMarketTime} (type: ${typeof quote.regularMarketTime})`);
                
                // Determine if data is fresh
                let freshnessStatus = 'STALE';
                if (marketStatus.includes('OPEN') && dataAge < 15) {
                    freshnessStatus = 'FRESH';
                } else if (marketStatus === 'CLOSED' && dataAge < 60) {
                    freshnessStatus = 'RECENT';
                } else if (marketStatus === 'JUST CLOSED' && dataAge < 30) {
                    freshnessStatus = 'FRESH';
                }
                
                console.log(`  Freshness: ${freshnessStatus}`);
                console.log();
            } else {
                console.log(`  No data available for ${symbol}`);
                console.log();
            }
            
        } catch (error) {
            console.log(`  Error fetching ${symbol}: ${error.message}`);
            console.log();
        }
    }
    
    console.log('=== SUMMARY ===');
    console.log(`Market is currently: ${marketStatus}`);
    if (marketStatus.includes('OPEN')) {
        console.log('✅ Data should be updating every few minutes during trading');
    } else if (marketStatus === 'JUST CLOSED') {
        console.log('⏰ Market just closed, data should reflect final prices');
    } else {
        console.log('🔒 Market is closed, data will be from last trading session');
    }
    
    console.log('\n=== RECOMMENDATION ===');
    if (marketStatus.includes('OPEN')) {
        console.log('🟢 Perfect time to test real-time signal detection');
    } else if (marketStatus === 'BREAK') {
        console.log('🟡 Market is on lunch break, limited activity expected');
    } else {
        console.log('🔴 Market is closed, signals will be based on previous session data');
    }
}

// Run the check
checkDataFreshness()
    .then(() => {
        console.log('\nData freshness check completed!');
        process.exit(0);
    })
    .catch(error => {
        console.error('Error:', error);
        process.exit(1);
    });