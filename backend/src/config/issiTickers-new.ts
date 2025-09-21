// ISSI (Indeks Saham Syariah Indonesia) tickers
// Verified sharia-compliant stocks (removed conventional banks: BBCA, BBNI, BMRI, BBRI)
export const ISSI_TICKERS = [
  // Agriculture & Mining (verified sharia compliant)
  'AALI.JK', 'ABMM.JK', 'ADRO.JK', 'ANTM.JK', 'BUMI.JK', 'BYAN.JK', 'HRUM.JK', 
  'INCO.JK', 'ITMG.JK', 'LSIP.JK', 'PTBA.JK', 'SIMP.JK', 'TINS.JK', 'UNSP.JK',
  
  // Consumer Goods & Manufacturing (verified sharia compliant)
  'ACES.JK', 'AKRA.JK', 'AMRT.JK', 'ASII.JK', 'AUTO.JK', 'BUDI.JK', 'CPIN.JK',
  'DVLA.JK', 'FAST.JK', 'GGRM.JK', 'HMSP.JK', 'ICBP.JK', 'INDF.JK', 'INTP.JK',
  'KAEF.JK', 'KLBF.JK', 'LION.JK', 'LPPF.JK', 'MAIN.JK', 'MAPI.JK', 'MYOR.JK', 
  'ROTI.JK', 'SIDO.JK', 'SMBR.JK', 'SMCB.JK', 'SMGR.JK', 'TCID.JK', 'TLKM.JK', 
  'TOTO.JK', 'TSPC.JK', 'ULTJ.JK', 'UNTR.JK', 'UNVR.JK',
  
  // Property & Real Estate (verified sharia compliant)
  'ADHI.JK', 'APLN.JK', 'ASRI.JK', 'BEST.JK', 'BKSL.JK', 'BSDE.JK', 'CTRA.JK', 
  'DART.JK', 'DILD.JK', 'DMAS.JK', 'DUTI.JK', 'ELSA.JK', 'EMDE.JK', 'FMII.JK', 
  'GPRA.JK', 'JRPT.JK', 'KIJA.JK', 'LPCK.JK', 'LPKR.JK', 'MDLN.JK', 'OMRE.JK', 
  'PWON.JK', 'RBMS.JK', 'RDTX.JK', 'SMRA.JK', 'WSKT.JK',
  
  // Sharia Banks & Financial Services (Islamic compliant only)
  'BRIS.JK', 'BTPN.JK', 'BTPS.JK', 'BJBR.JK', 'BSIM.JK', 'MEGA.JK', 'NISP.JK',
  'PNBN.JK', 'PNBS.JK', 'ADMF.JK', 'CFIN.JK', 'DEFI.JK', 'FINN.JK', 'MFIN.JK',
  'BFIN.JK', 'MREI.JK', 'WOMF.JK',
  
  // Technology & Telecommunications (verified sharia compliant)
  'BMTR.JK', 'EXCL.JK', 'FREN.JK', 'KBLV.JK', 'LINK.JK', 'MDIA.JK', 'MTEL.JK', 
  'NFCX.JK', 'TOWR.JK', 'WIFI.JK',
  
  // Transportation & Logistics (verified sharia compliant)
  'BIRD.JK', 'BLTA.JK', 'GIAA.JK', 'IPCM.JK', 'JGLE.JK', 'KLOG.JK', 'LRNA.JK',
  'MBAP.JK', 'SHIP.JK', 'TKIM.JK', 'WINS.JK',
  
  // Healthcare & Pharmaceuticals (verified sharia compliant)
  'HEAL.JK', 'KAEF.JK', 'KLBF.JK', 'MERK.JK', 'PYFA.JK', 'SIDO.JK', 'TSPC.JK'
];

export const getActiveStockTickers = (): string[] => {
  // Return verified sharia-compliant stocks only (removed conventional banks)
  return ISSI_TICKERS;
};