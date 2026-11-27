const COLORS = {
  CRITICAL: { stroke:'#d13438', textColor:'#d13438', bg:'rgba(209,52,56,0.1)',  border:'rgba(209,52,56,0.3)'  },
  HIGH:     { stroke:'#f7630c', textColor:'#f7630c', bg:'rgba(247,99,12,0.1)', border:'rgba(247,99,12,0.3)' },
  MEDIUM:   { stroke:'#c19100', textColor:'#c19100', bg:'rgba(234,179,8,0.1)',  border:'rgba(234,179,8,0.3)'  },
  LOW:      { stroke:'#107c10', textColor:'#107c10', bg:'rgba(16,124,16,0.1)', border:'rgba(16,124,16,0.3)' },
};
export default function RiskScoreGauge({ score, riskBand }) {
  const c = COLORS[riskBand] || COLORS.LOW;
  const r = 60, circ = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;
  return (
    <div style={{ display:'flex',flexDirection:'column',alignItems:'center',padding:'1.5rem',
      borderRadius:'16px',border:`1px solid ${c.border}`,background:c.bg,backdropFilter:'blur(8px)' }}>
      <div style={{ position:'relative',display:'flex',alignItems:'center',justifyContent:'center' }}>
        <svg width="160" height="160" style={{ transform:'rotate(-90deg)' }}>
          <circle cx="80" cy="80" r={r} stroke="#525252" strokeWidth="12" fill="transparent" />
          <circle cx="80" cy="80" r={r} stroke={c.stroke} strokeWidth="12" fill="transparent"
            strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
            style={{ transition:'stroke-dashoffset 1s ease-out' }} />
        </svg>
        <div style={{ position:'absolute',textAlign:'center' }}>
          <div style={{ fontSize:'2.5rem',fontWeight:800,color:'#fff' }}>{score}</div>
          <div style={{ fontSize:'11px',color: '#adadad',textTransform:'uppercase',fontWeight:600 }}>Threat Score</div>
        </div>
      </div>
      <div style={{ marginTop:'12px',padding:'4px 14px',borderRadius:'999px',fontSize:'11px',
        fontWeight:700,textTransform:'uppercase',color:c.textColor,border:`1px solid ${c.border}`,background:c.bg }}>
        {riskBand} THREAT LEVEL
      </div>
    </div>
  );
}
