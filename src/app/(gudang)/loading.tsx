export default function GudangLoading() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="space-y-2">
        <div className="h-7 w-56 rounded-lg bg-[#e4dccf]/80" />
        <div className="h-4 w-80 max-w-full rounded-lg bg-[#e4dccf]/60" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="pos-card h-24 bg-[#e8e0d3]" />
        <div className="pos-card h-24 bg-[#e8e0d3]" />
        <div className="pos-card h-24 bg-[#e8e0d3]" />
      </div>
      <div className="pos-card h-64 bg-[#e8e0d3]" />
    </div>
  );
}
