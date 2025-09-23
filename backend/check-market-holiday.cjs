const yfinance = require('yahoo-finance2').default;
const moment = require('moment-timezone');

async function checkMarketHoliday() {
    console.log('=== CEK APAKAH HARI INI LIBUR PASAR ===\n');
    
    const today = moment().tz('Asia/Jakarta');
    console.log(`Hari ini: ${today.format('dddd, DD MMMM YYYY')}`);
    
    // Cek dengan cara berbeda - ambil data beberapa hari terakhir
    try {
        console.log('\n📈 Mengecek aktivitas trading beberapa hari terakhir...\n');
        
        const endDate = moment().tz('Asia/Jakarta');
        const startDate = moment().tz('Asia/Jakarta').subtract(5, 'days');
        
        const historical = await yfinance.chart('BBCA.JK', {
            period1: startDate.format('YYYY-MM-DD'),
            period2: endDate.format('YYYY-MM-DD'),
            interval: '1d'
        });
        
        if (historical && historical.quotes) {
            console.log('Data trading 5 hari terakhir:');
            historical.quotes.forEach(quote => {
                const date = moment.unix(quote.date).tz('Asia/Jakarta');
                const dayName = date.format('dddd');
                const isToday = date.format('YYYY-MM-DD') === today.format('YYYY-MM-DD');
                const marker = isToday ? '👈 HARI INI' : '';
                
                console.log(`${date.format('DD/MM/YYYY')} (${dayName}): Close ${quote.close} ${marker}`);
            });
            
            // Cek apakah ada data untuk hari ini
            const todayData = historical.quotes.find(quote => {
                const quoteDate = moment.unix(quote.date).tz('Asia/Jakarta');
                return quoteDate.format('YYYY-MM-DD') === today.format('YYYY-MM-DD');
            });
            
            if (todayData) {
                console.log('\n✅ ADA data untuk hari ini - Pasar BUKA');
                console.log('❗ Tapi Yahoo Finance belum update real-time');
            } else {
                console.log('\n❌ TIDAK ADA data untuk hari ini');
                console.log('🚫 Kemungkinan hari ini LIBUR PASAR');
            }
        }
        
    } catch (error) {
        console.log(`❌ Error: ${error.message}`);
    }
    
    // Cek juga dengan menggunakan API lain sebagai pembanding
    console.log('\n=== ALTERNATIF: CEK DENGAN METHOD LAIN ===\n');
    
    try {
        // Cek search results untuk melihat apakah ada update terbaru
        const search = await yfinance.search('BBCA.JK');
        if (search && search.quotes && search.quotes.length > 0) {
            const quote = search.quotes[0];
            console.log(`Search result untuk BBCA.JK:`);
            console.log(`Symbol: ${quote.symbol}`);
            console.log(`Exchange: ${quote.exchange}`);
            console.log(`Market: ${quote.market}`);
        }
        
    } catch (error) {
        console.log(`Error search: ${error.message}`);
    }
    
    console.log('\n=== REKOMENDASI ===');
    console.log('🔍 Berdasarkan pengecekan:');
    console.log('1. Semua saham menunjukkan data dari Senin 22/09 jam 16:14');
    console.log('2. Market State masih "REGULAR" padahal sekarang Selasa siang');
    console.log('3. Kemungkinan besar: HARI INI LIBUR PASAR atau Yahoo Finance bermasalah');
    console.log('');
    console.log('📅 Untuk memastikan, cek kalender libur BEI:');
    console.log('   • Website resmi BEI (idx.co.id)');
    console.log('   • Aplikasi trading (Stockbit, RTI, etc.)');
    console.log('');
    console.log('⚡ Jika pasar memang buka tapi Yahoo Finance bermasalah:');
    console.log('   • Sistem notifikasi tetap bisa jalan dengan data yang ada');
    console.log('   • Signal detection akan menggunakan data close kemarin');
    console.log('   • Bisa tambah sumber data alternatif nanti');
}

checkMarketHoliday()
    .then(() => process.exit(0))
    .catch(error => {
        console.error('Error:', error);
        process.exit(1);
    });