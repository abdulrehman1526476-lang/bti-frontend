export const CARD_SHADOW = '0 1px 3px rgba(0,0,0,0.35)'

export const BAND = {
  CRITICAL: { color: '#f1707b', bg: 'rgba(241,112,123,0.12)', border: 'rgba(241,112,123,0.28)' },
  HIGH:     { color: '#faa06b', bg: 'rgba(250,160,107,0.12)', border: 'rgba(250,160,107,0.28)' },
  MEDIUM:   { color: '#ffc83d', bg: 'rgba(255,200,61,0.12)', border: 'rgba(255,200,61,0.30)' },
  LOW:      { color: '#54b054', bg: 'rgba(84,176,84,0.12)', border: 'rgba(84,176,84,0.28)' },
}

export const bandOf = (s) => s >= 80 ? 'CRITICAL' : s >= 60 ? 'HIGH' : s >= 40 ? 'MEDIUM' : 'LOW'

export const apiError = (e, fallback) => {
  const d = e?.response?.data?.detail
  if (Array.isArray(d)) return d.map(x => x.msg).join('; ') || fallback
  return typeof d === 'string' ? d : fallback
}
