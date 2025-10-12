export default function StatBox({ label, value, icon }) {
  return (
    <div className="dh-card">
      <div className="flex items-center justify-between bg-gradient-to-r from-dh-primary to-dh-secondary px-3 py-2">
        <span className="font-display text-sm uppercase tracking-wider text-black/90">{label}</span>
        <span className="animate-fire text-black/70">{icon}</span>
      </div>
      <div className="p-4 text-2xl font-semibold">{value}</div>
    </div>
  );
}
