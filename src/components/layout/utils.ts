export function shortenAddress(value: string) {
  if (value.length <= 10) {
    return value;
  }
  return `${value.slice(0, 6)}…${value.slice(-4)}`;
}

export function statusBadgeClass(status: string, hasError?: string) {
  if (hasError || status === "error") {
    return "bg-destructive/15 text-destructive border border-destructive/40";
  }
  if (status === "ready" || status === "success" || status === "connected") {
    return "bg-emerald-500/15 text-emerald-700 border border-emerald-500/30 dark:text-emerald-200";
  }
  if (status === "fetching" || status === "pending" || status === "connecting") {
    return "bg-amber-500/15 text-amber-700 border border-amber-500/30 dark:text-amber-200";
  }
  return "bg-muted text-muted-foreground border border-border/60";
}
