export default function Loading() {
  return (
    <div className="page">
      <div className="skeleton" style={{ height: 380, borderRadius: 24, marginBottom: 30 }} />
      <div className="product-grid">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton" style={{ aspectRatio: ".72", borderRadius: 18 }} />)}</div>
    </div>
  );
}
