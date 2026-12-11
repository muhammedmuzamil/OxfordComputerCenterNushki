export default function MiniBarChart({ title, data = [], description = "" }) {
  const safeData = data.map((item) => ({
    label: String(item.label || ""),
    value: Math.max(0, Number(item.value) || 0),
  }));
  const maxValue = Math.max(1, ...safeData.map((item) => item.value));
  const colors = ["#16B8E8", "#F5B91B", "#34D399", "#FB7185", "#818CF8"];

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm" aria-label={title}>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-black text-[#082B59]">{title}</h3>
        {description && <p className="text-[11px] text-slate-500">{description}</p>}
      </div>
      {safeData.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" role="img" aria-label={safeData.map((item) => `${item.label}: ${item.value}`).join(", ")}>
          {safeData.map((item, index) => {
            const height = Math.max(3, (item.value / maxValue) * 44);
            return <div key={`${item.label}-${index}`} className="min-w-0">
              <div className="flex h-16 items-end overflow-hidden rounded-lg bg-slate-50 px-2 pt-2">
                <svg viewBox="0 0 48 48" className="h-full w-full" preserveAspectRatio="none" aria-hidden="true">
                  <rect x="7" y={48 - height} width="34" height={height} rx="4" fill={colors[index % colors.length]} />
                </svg>
              </div>
              <div className="mt-1 flex items-center justify-between gap-1 text-[10px]">
                <span className="truncate font-semibold text-slate-500" title={item.label}>{item.label}</span>
                <strong className="shrink-0 text-slate-700">{item.value}</strong>
              </div>
            </div>;
          })}
        </div>
      ) : <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-500">No chart data is available yet.</p>}
    </section>
  );
}
