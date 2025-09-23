const moment = require('moment-timezone');

console.log('=== SYSTEM TIME CHECK ===');
console.log('JavaScript Date:', new Date());
console.log('Node.js process time:', new Date().toISOString());
console.log('Moment default:', moment().format());
console.log('Moment Jakarta:', moment().tz('Asia/Jakarta').format());
console.log('Unix timestamp:', Math.floor(Date.now() / 1000));

// Check if we can get actual real-time data
console.log('\n=== SIMPLE YAHOO TEST ===');
const yfinance = require('yahoo-finance2').default;

async function quickTest() {
    try {
        const quote = await yfinance.quote('BBCA.JK');
        console.log('BBCA.JK current price:', quote.regularMarketPrice);
        console.log('Market time (raw):', quote.regularMarketTime);
        console.log('Market time (formatted):', moment(quote.regularMarketTime).tz('Asia/Jakarta').format());
        console.log('Previous close:', quote.regularMarketPreviousClose);
        console.log('Market state:', quote.marketState);
        
        // Try to get recent historical data
        console.log('\n=== RECENT HISTORICAL DATA ===');
        const historical = await yfinance.historical('BBCA.JK', {
            period1: moment().subtract(3, 'days').format('YYYY-MM-DD'),
            period2: moment().format('YYYY-MM-DD'),
            interval: '1d'
        });
        
        console.log('Historical data (last 3 entries):');
        historical.slice(-3).forEach(entry => {
            console.log(`Date: ${moment(entry.date).format('YYYY-MM-DD')}, Close: ${entry.close}`);
        });
        
    } catch (error) {
        console.error('Error:', error.message);
    }
}

quickTest();