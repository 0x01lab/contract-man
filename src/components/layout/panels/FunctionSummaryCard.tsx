type FunctionSummaryCardProps = {
  readCount: number;
  writeCount: number;
  total: number;
};

export function FunctionSummaryCard({
  readCount,
  writeCount,
  total,
}: FunctionSummaryCardProps) {
  return (
    <div className="rounded-lg border border-border/70 bg-background/70 p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">函数总览</p>
        <span className="text-xs text-muted-foreground">
          共 {total} 个函数
        </span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
        <SummaryBadge label="Read" value={readCount} tone="emerald" />
        <SummaryBadge label="Write" value={writeCount} tone="amber" />
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        功能面板即将支持函数筛选、参数生成与调用执行。敬请期待。
      </p>
    </div>
  );
}

function SummaryBadge({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "emerald" | "amber";
}) {
  const toneClasses =
    tone === "emerald"
      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-200"
      : "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-200";

  return (
    <div
      className={`flex items-center justify-between rounded-md border px-3 py-2 ${toneClasses}`}
    >
      <span className="text-xs font-medium uppercase tracking-wide">
        {label}
      </span>
      <span className="text-base font-semibold">{value}</span>
    </div>
  );
}
