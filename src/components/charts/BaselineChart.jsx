import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'

const TOOLTIP_STYLE = { background: '#1f1f1f', border: '1px solid #3d3d3d', borderRadius: 4, fontSize: 11, color: '#ffffff', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }

export default function BaselineChart({ data = [] }) {
  if (!data.length) return <div className="flex items-center justify-center h-40 text-text-muted text-sm">No baseline data</div>
  return (
    <ResponsiveContainer width="100%" height={200} minWidth={0}>
      <BarChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#3d3d3d" />
        <XAxis dataKey="dimension" tick={{ fill: '#adadad', fontSize: 10 }} angle={-25} textAnchor="end" height={50} />
        <YAxis tick={{ fill: '#adadad', fontSize: 10 }} />
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Legend wrapperStyle={{ fontSize: 11, color: '#adadad' }} />
        <Bar dataKey="baseline" name="14-Day Baseline" fill="#525252" radius={[3,3,0,0]} />
        <Bar dataKey="current"  name="Latest Day" fill="#f1707b" radius={[3,3,0,0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}
