const yfinance = require('yahoo-finance2').default;
const moment = require('moment-timezone');

async function checkIndonesianMarket() {
    console.log('=== CEK STATUS PASAR INDONESIA ===\n');
    
    const now = moment().tz('Asia/Jakarta');
    console.log(`Waktu Sekarang: ${now.format('dddd, DD MMMM YYYY, HH:mm')} WIB`);
    
    // Cek beberapa saham aktif Indonesia
    const activeStocks = ['BBCA.JK', 'BBRI.JK', 'GOTO.JK', 'BUKA.JK', 'EMTK.JK'];
    
    console.log('\n=== CEK DATA SAHAM AKTIF ===\n');
    
    for (const symbol of activeStocks) {
        try {
            console.log(`📊 ${symbol}:`);
            
            // Get quote dengan lebih detail
            const quote = await yfinance.quoteSummary(symbol, {
                modules: ['price', 'summaryDetail']
            });
            
            if (quote && quote.price) {
                const price = quote.price;
                const marketTime = moment(price.regularMarketTime).tz('Asia/Jakarta');
                const dataAge = now.diff(marketTime, 'minutes');
                
                console.log(`   Harga: ${price.regularMarketPrice?.fmt || 'N/A'}`);
                console.log(`   Market State: ${price.marketState}`);
                console.log(`   Waktu Data: ${marketTime.format('DD/MM HH:mm')} WIB`);
                console.log(`   Umur Data: ${dataAge} menit`);
                console.log(`   Volume: ${price.regularMarketVolume?.fmt || 'N/A'}`);
                
                // Check if fresh
                if (dataAge < 30 && price.marketState === 'REGULAR') {
                    console.log(`   ✅ FRESH - Data terbaru!`);
                } else if (dataAge < 60) {
                    console.log(`   🟡 RECENT - Cukup baru`);
                } else {
                    console.log(`   🔴 STALE - Data lama`);
                }
                console.log();
                
            } else {
                console.log(`   ❌ Tidak ada data untuk ${symbol}\n`);
            }
            
        } catch (error) {
            console.log(`   ❌ Error: ${error.message}\n`);
        }
    }
    
    // Cek historical untuk hari ini
    console.log('=== CEK DATA HARI INI ===\n');
    try {
        const today = now.format('YYYY-MM-DD');
        const historical = await yfinance.chart('BBCA.JK', {
            period1: today,
            period2: today,
            interval: '5m'  // 5 menit interval
        });
        
        if (historical && historical.quotes && historical.quotes.length > 0) {
            console.log(`✅ Ada ${historical.quotes.length} data 5-menit untuk hari ini`);
            const latestQuote = historical.quotes[historical.quotes.length - 1];
            const latestTime = moment.unix(latestQuote.date).tz('Asia/Jakarta');
            console.log(`Data terakhir: ${latestTime.format('HH:mm')} WIB, Close: ${latestQuote.close}`);
        } else {
            console.log('❌ Tidak ada data intraday untuk hari ini');
        }
        
    } catch (error) {
        console.log(`❌ Error cek data hari ini: ${error.message}`);
    }
    
    console.log('\n=== KESIMPULAN ===');
    const currentHour = now.hour();
    const currentMinute = now.minute();
    
    if (currentHour >= 9 && currentHour < 15) {
        if ((currentHour === 9) || 
            (currentHour >= 10 && currentHour < 12) ||
            (currentHour === 13 && currentMinute >= 30) ||
            (currentHour >= 14 && currentHour < 15)) {
            console.log('🟢 Pasar sedang BUKA - Data seharusnya update real-time');
            console.log('🔍 Jika data masih lama, kemungkinan:');
            console.log('   • Yahoo Finance delay untuk pasar Indonesia');
            console.log('   • Hari ini mungkin libur pasar');
            console.log('   • Volume trading rendah');
        } else {
            console.log('🟡 Pasar sedang ISTIRAHAT (12:00-13:30)');
        }
    } else {
        console.log('🔴 Pasar TUTUP - Data dari sesi terakhir');
    }
}

checkIndonesianMarket()
    .then(() => process.exit(0))
    .catch(error => {
        console.error('Error:', error);
        process.exit(1);
    });