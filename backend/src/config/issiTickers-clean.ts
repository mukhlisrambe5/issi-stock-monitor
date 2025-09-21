// ISSI (Indeks Saham Syariah Indonesia) tickers - Cleaned Version
// Removed conventional banks: BBCA, BBNI, BMRI, BBRI (not sharia compliant)
export const ISSI_TICKERS = [
  'AALI.JK', 'ADRO.JK', 'ANTM.JK', 'ASII.JK', 'BSDE.JK', 'CPIN.JK', 'GGRM.JK', 
  'HMSP.JK', 'ICBP.JK', 'INDF.JK', 'INTP.JK', 'KLBF.JK', 'LPPF.JK', 'MAIN.JK', 
  'MYOR.JK', 'ROTI.JK', 'SIDO.JK', 'SMCB.JK', 'SMGR.JK', 'TLKM.JK', 'TOTO.JK', 
  'TSPC.JK', 'UNTR.JK', 'UNVR.JK', 'BRIS.JK', 'BTPN.JK', 'BSIM.JK', 'MEGA.JK',
  'NISP.JK', 'PNBN.JK', 'PNBS.JK', 'EXCL.JK', 'FREN.JK', 'LINK.JK', 'MTEL.JK',
  'TOWR.JK', 'WIFI.JK', 'BIRD.JK', 'BLTA.JK', 'GIAA.JK', 'HEAL.JK', 'KAEF.JK',
  'MERK.JK', 'PYFA.JK', 'ADHI.JK', 'APLN.JK', 'ASRI.JK', 'BEST.JK', 'CTRA.JK',
  'DILD.JK', 'DMAS.JK', 'DUTI.JK', 'ELSA.JK', 'EMDE.JK', 'GPRA.JK', 'JRPT.JK',
  'KIJA.JK', 'LPCK.JK', 'LPKR.JK', 'MDLN.JK', 'OMRE.JK', 'PWON.JK', 'RBMS.JK',
  'RDTX.JK', 'SMRA.JK', 'WSKT.JK', 'ABMM.JK', 'ACES.JK', 'AKRA.JK', 'AMRT.JK',
  'AUTO.JK', 'BUDI.JK', 'DVLA.JK', 'FAST.JK', 'INCO.JK', 'ITMG.JK', 'LION.JK',
  'MAPI.JK', 'PTBA.JK', 'SIMP.JK', 'SMBR.JK', 'TCID.JK', 'TINS.JK', 'ULTJ.JK',
  'UNSP.JK', 'BUMI.JK', 'BYAN.JK', 'HRUM.JK', 'LSIP.JK', 'SKBM.JK', 'BKSL.JK',
  'DART.JK', 'FMII.JK', 'BMTR.JK', 'KBLV.JK', 'MDIA.JK', 'NFCX.JK', 'IPCM.JK',
  'JGLE.JK', 'KLOG.JK', 'LRNA.JK', 'MBAP.JK', 'SHIP.JK', 'TKIM.JK', 'WINS.JK',
  'ADMF.JK', 'CFIN.JK', 'DEFI.JK', 'FINN.JK', 'MFIN.JK', 'BFIN.JK', 'MREI.JK',
  'WOMF.JK'
];

export const getActiveStockTickers = (): string[] => {
  return ISSI_TICKERS;
};