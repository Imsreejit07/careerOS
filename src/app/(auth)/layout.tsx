export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#070b0a] text-neutral-200 font-sans relative overflow-hidden flex items-center justify-center py-12 px-4 selection:bg-[#5ed29c]/20 selection:text-white">
      {/* Lightweight ambient CSS background (no video 404s or GPU blur filters) */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background:
            "radial-gradient(circle at 50% 42%, rgba(94, 210, 156, 0.14) 0%, rgba(6, 182, 212, 0.04) 36%, transparent 70%)",
        }}
      />

      {/* Grid line overlay */}
      <div className="pointer-events-none absolute inset-0 z-10 flex justify-between px-4 md:px-12 lg:px-24">
        <div className="w-[1px] h-full bg-white/[0.04]" />
        <div className="w-[1px] h-full bg-white/[0.04]" />
      </div>

      {/* Auth content card wrapper */}
      <div className="relative w-full max-w-md z-20 animate-fade-in">
        {children}
      </div>
    </div>
  );
}
