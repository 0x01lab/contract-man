import { useMemo } from "react";

import { History, Network, Shield, Workflow } from "lucide-react";

import { shortenAddress } from "@/components/layout/utils";
import { useHistoryStore, useNetworkStore, useTraceStore, useWalletStore } from "@/stores";

export function StatusBar() {
  const chains = useNetworkStore((state) => state.chains);
  const activeChainId = useNetworkStore((state) => state.activeChainId);
  const rpcEndpoints = useNetworkStore((state) => state.rpcEndpoints);
  const walletStatus = useWalletStore((state) => state.status);
  const walletAddress = useWalletStore((state) => state.address);
  const historyCount = useHistoryStore((state) => state.entries.length);
  const traceStatus = useTraceStore((state) => {
    const traceId = state.activeTraceId;
    if (!traceId) {
      return "idle";
    }
    const activeTrace = state.traces[traceId];
    return activeTrace?.summary.status ?? "idle";
  });

  const activeChain = useMemo(
    () => chains.find((item) => item.id === activeChainId),
    [chains, activeChainId]
  );
  const endpoint = rpcEndpoints[activeChainId];

  const items = [
    {
      icon: <History className="size-3.5" />,
      label:
        historyCount > 0
          ? `${historyCount} saved call${historyCount > 1 ? "s" : ""}`
          : "History empty",
    },
    {
      icon: <Network className="size-3.5" />,
      label: activeChain
        ? `${activeChain.name} · ${endpoint?.label ?? endpoint?.url ?? "RPC required"}`
        : "No chain selected",
    },
    {
      icon: <Shield className="size-3.5" />,
      label:
        walletStatus === "connected" && walletAddress
          ? `Wallet ${shortenAddress(walletAddress)}`
          : walletStatus === "connecting"
            ? "Wallet connecting…"
            : "Wallet disconnected",
    },
    {
      icon: <Workflow className="size-3.5" />,
      label: `Trace ${traceStatus}`,
    },
  ];

  return (
    <footer className="border-t border-border/80 bg-card/80 px-5 py-2 text-xs text-muted-foreground backdrop-blur">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
        {items.map((item) => (
          <div key={item.label} className="flex items-center gap-2">
            {item.icon}
            <span>{item.label}</span>
          </div>
        ))}
      </div>
    </footer>
  );
}
