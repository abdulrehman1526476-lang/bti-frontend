export default function Skeleton({ height = 20, width = '100%', borderRadius = 6 }) {
  return (
    <div style={{
      height, width, borderRadius,
      background: 'linear-gradient(90deg, #262626 25%, #525252 50%, #262626 75%)',
      backgroundSize: '200% 100%',
      animation: 'shimmer 1.5s infinite',
    }} />
  );
}
