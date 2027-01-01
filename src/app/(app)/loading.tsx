export default function AppLoading() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-1 animate-pulse">
      <div className="space-y-2">
        <div className="h-4 w-32 rounded bg-white/5" />
        <div className="h-7 w-64 rounded bg-white/10" />
        <div className="h-3 w-80 rounded bg-white/5" />
      </div>
      <div className="grid gap-6 md:grid-cols-3">
        <div className="h-[220px] rounded-2xl bg-white/[0.03] border border-white/[0.05]" />
        <div className="h-[220px] rounded-2xl bg-white/[0.03] border border-white/[0.05]" />
        <div className="h-[220px] rounded-2xl bg-white/[0.03] border border-white/[0.05]" />
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="h-[260px] rounded-2xl bg-white/[0.03] border border-white/[0.05]" />
        <div className="h-[260px] rounded-2xl bg-white/[0.03] border border-white/[0.05]" />
      </div>
    </div>
  );
}
