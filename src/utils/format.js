/**
 * Extract a human-readable error string from an Axios error.
 * Handles both plain string detail and Pydantic v2 array-of-objects format.
 */
export function getApiError(err, fallback = 'An unexpected error occurred.') {
  const detail = err?.response?.data?.detail
  if (!detail) return fallback
  if (Array.isArray(detail)) {
    return detail.map(e => e.msg || JSON.stringify(e)).join('; ')
  }
  return String(detail)
}

// Append Z so bare ISO strings (no tz offset) are parsed as UTC, then display in local time
const toUtc = (iso) => (iso && !iso.endsWith('Z') && !iso.match(/[+-]\d{2}:\d{2}$/) ? iso + 'Z' : iso)

export const formatDate = (iso) => {
  if (!iso) return '—'
  return new Date(toUtc(iso)).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}
export const formatDateOnly = (iso) => {
  if (!iso) return '—'
  return new Date(toUtc(iso)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}
export const formatBytes = (bytes) => {
  if (!bytes) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
}
export const riskBandClass = (band) => ({
  CRITICAL: 'badge-critical', HIGH: 'badge-high', MEDIUM: 'badge-medium', LOW: 'badge-low'
}[band?.toUpperCase()] || 'badge-low')

export const riskColor = (band) => ({
  CRITICAL: '#f1707b', HIGH: '#faa06b', MEDIUM: '#ffc83d', LOW: '#54b054'
}[band?.toUpperCase()] || '#54b054')

export const scoreColor = (score) => {
  if (score >= 80) return '#f1707b'
  if (score >= 60) return '#faa06b'
  if (score >= 40) return '#ffc83d'
  return '#54b054'
}
