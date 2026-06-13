export default function Loading() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="h-8 w-72 rounded-xl bg-slate-200" />
      <div className="h-4 w-full max-w-xl rounded-lg bg-slate-200" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-36 rounded-2xl bg-white" />
        ))}
      </div>
      <div className="h-96 rounded-2xl bg-white" />
    </div>
  );
}

