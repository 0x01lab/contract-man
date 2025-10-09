import { Cable } from "lucide-react";

import { Button } from "@/components/ui/button";
import { shortenAddress } from "@/components/layout/utils";
import { useNetworkStore, useWalletStore } from "@/stores";

export function TopNav() {
  const chains = useNetworkStore((state) => state.chains);
  const activeChainId = useNetworkStore((state) => state.activeChainId);
  const setActiveChainId = useNetworkStore((state) => state.setActiveChainId);
  const walletStatus = useWalletStore((state) => state.status);
  const walletAddress = useWalletStore((state) => state.address);
  const activeChain = chains.find((item) => item.id === activeChainId);
  const walletLabel =
    walletStatus === "connected" && walletAddress
      ? shortenAddress(walletAddress)
      : walletStatus === "connecting"
        ? "Connecting..."
        : "Connect Wallet";

  return (
    <header className="border-b border-border/80 bg-card/80 backdrop-blur">
      <div className="flex h-14 items-center gap-3 px-5">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Cable className="size-4 text-primary" />
          <span>Contract Man</span>
        </div>
        <span className="hidden items-center gap-1 text-xs text-muted-foreground sm:flex">
          <span className="size-1 rounded-full bg-emerald-500" />
          {activeChain ? `Active chain: ${activeChain.name}` : "Select a chain"}
        </span>
        <div className="ml-auto flex items-center gap-2">
          <div className="hidden items-center gap-2 md:flex">
            <label
              htmlFor="active-chain"
              className="text-xs font-medium text-muted-foreground"
            >
              Network
            </label>
            <select
              id="active-chain"
              className="h-9 rounded-md border border-border bg-background px-3 text-sm shadow-sm focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              value={activeChainId}
              onChange={(event) => setActiveChainId(event.target.value)}
            >
              {chains.map((chain) => (
                <option key={chain.id} value={chain.id}>
                  {chain.name}
                </option>
              ))}
            </select>
          </div>
          <Button size="sm" variant={walletStatus === "connected" ? "secondary" : "default"}>
            {walletLabel}
          </Button>
        </div>
      </div>
    </header>
  );
}
