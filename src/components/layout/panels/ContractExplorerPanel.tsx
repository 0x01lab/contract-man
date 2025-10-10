import { useState } from "react";

import { Archive, Network } from "lucide-react";

import {
  PanelContainer,
  EmptyState,
} from "@/components/layout/panels/PanelScaffold";
import { ContractConnectionForm } from "@/components/layout/panels/ContractConnectionForm";
import { ManualInterfaceDialog } from "@/components/layout/panels/ManualInterfaceDialog";
import { statusBadgeClass, shortenAddress } from "@/components/layout/utils";
import { cn } from "@/lib/utils";
import { useContractStore } from "@/stores";
import type { ContractConnection, ContractLoadStatus } from "@/types";

export function ContractExplorerPanel() {
  const [manualDialogOpen, setManualDialogOpen] = useState(false);
  const activeContract = useContractStore((state) => state.activeContract);
  const status = useContractStore((state) => state.status);
  const error = useContractStore((state) => state.error);

  return (
    <PanelContainer
      header={{
        title: "Contract Explorer",
        description: "Manage chain, contracts, and ABI/IDL sources.",
        icon: <Archive />,
      }}
    >
      <div className="space-y-4">
        <ContractConnectionForm onManualUpload={() => setManualDialogOpen(true)} />
        {activeContract ? (
          <ActiveContractCard
            contract={activeContract}
            status={status}
            error={error}
          />
        ) : (
          <EmptyState
            title="Connect a contract"
            description="Enter an address and select a network to load ABI or IDL definitions."
            icon={<Network className="size-6" />}
            actionLabel="Add Connection"
          />
        )}
      </div>
      <ManualInterfaceDialog
        open={manualDialogOpen}
        onOpenChange={setManualDialogOpen}
      />
    </PanelContainer>
  );
}

function ActiveContractCard({
  contract,
  status,
  error,
}: {
  contract: ContractConnection;
  status: ContractLoadStatus;
  error?: string;
}) {
  return (
    <div className="space-y-4 rounded-lg border border-border/70 bg-background/70 p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-semibold leading-snug">
            {contract.displayName ?? contract.name ?? shortenAddress(contract.address)}
          </p>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {contract.kind} · {contract.chainId}
          </p>
          <p className="break-all text-xs text-muted-foreground">{contract.address}</p>
        </div>
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-xs font-medium capitalize",
            statusBadgeClass(status, error)
          )}
        >
          {error ? "error" : status}
        </span>
      </div>
      {contract.interface ? (
        <dl className="grid grid-cols-2 gap-4 text-xs">
          <div className="space-y-0.5">
            <dt className="text-muted-foreground">Format</dt>
            <dd className="font-medium uppercase">{contract.interface.format}</dd>
          </div>
          <div className="space-y-0.5">
            <dt className="text-muted-foreground">Source</dt>
            <dd className="font-medium capitalize">{contract.interface.source}</dd>
          </div>
          <div className="space-y-0.5">
            <dt className="text-muted-foreground">Functions</dt>
            <dd className="font-medium">
              {contract.interface.functionCount ?? 0} detected
            </dd>
          </div>
          <div className="space-y-0.5">
            <dt className="text-muted-foreground">Updated</dt>
            <dd className="font-medium">
              {contract.interface.fetchedAt
                ? new Date(contract.interface.fetchedAt).toLocaleTimeString()
                : "Pending"}
            </dd>
          </div>
        </dl>
      ) : (
        <p className="text-xs text-muted-foreground">
          ABI/IDL metadata will appear here once loaded.
        </p>
      )}
      {error ? (
        <p className="rounded-md border border-destructive/40 bg-destructive/10 p-2 text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
