import { Archive } from 'lucide-react'

export default function EmptyState({ icon: Icon = Archive, title, message }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <Icon size={28} strokeWidth={1.5} className="text-text-muted mb-3" />
      <p className="text-text-primary font-medium">{title}</p>
      {message && <p className="text-text-secondary text-sm mt-1">{message}</p>}
    </div>
  )
}
