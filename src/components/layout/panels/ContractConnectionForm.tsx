import { FormEvent, useState } from "react";

import { Loader2, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { shortenAddress } from "@/components/layout/utils";
import { useContractStore, useNetworkStore } from "@/stores";

type FormStatus = "idle" | "submitting";

export function ContractConnectionForm({
  onManualUpload,
}: {
  onManualUpload: () => void;
}) {
  const activeChain = useNetworkStore((state) =>
    state.chains.find((item) => item.id === state.activeChainId)
  );
  const setActiveContract = useContractStore((state) => state.setActiveContract);
  const fetchInterface = useContractStore(
    (state) => state.fetchActiveContractInterface
  );
  const contractError = useContractStore((state) => state.error);
  const contractStatus = useContractStore((state) => state.status);

  const [address, setAddress] = useState("");
  const [formError, setFormError] = useState<string>();
  const [status, setStatus] = useState<FormStatus>("idle");

  const isLoading = status === "submitting" || contractStatus === "fetching";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(undefined);

    if (!activeChain) {
      setFormError("Select a network before connecting.");
      return;
    }
    const value = address.trim();
    if (!value) {
      setFormError("Enter a contract address or program ID.");
      return;
    }
    if (activeChain.kind === "EVM" && !isValidEvmAddress(value)) {
      setFormError(
        "Enter a valid EVM address (0x followed by 40 hex characters)."
      );
      return;
    }

    try {
      setStatus("submitting");
      setActiveContract({
        address: value,
        chainId: activeChain.id,
        kind: activeChain.kind,
        name: activeChain.name,
        displayName: `${activeChain.name} · ${shortenAddress(value)}`,
      });
      await fetchInterface();
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Failed to load contract interface."
      );
    } finally {
      setStatus("idle");
    }
  };

  return (
    <form
      className="space-y-3 rounded-lg border border-border/70 bg-background/70 p-4"
      onSubmit={handleSubmit}
    >
      <div className="space-y-1.5">
        <label
          htmlFor="contract-address"
          className="text-xs font-medium text-muted-foreground"
        >
          Contract address / Program ID
        </label>
        <input
          id="contract-address"
          name="contract-address"
          placeholder="0x..."
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm shadow-sm focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" size="sm" disabled={isLoading}>
          {isLoading ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Fetching...
            </>
          ) : (
            "Load interface"
          )}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={onManualUpload}
        >
          <Upload className="size-4" />
          Manual upload
        </Button>
        {activeChain ? (
          <p className="text-xs text-muted-foreground">
            Network: {activeChain.name} · {activeChain.kind}
          </p>
        ) : (
          <p className="text-xs text-destructive">Select a network to continue.</p>
        )}
      </div>
      {(formError ?? contractError) ? (
        <p className="text-xs text-destructive">
          {formError ?? contractError}
        </p>
      ) : null}
    </form>
  );
}

function isValidEvmAddress(value: string) {
  return /^0x[a-fA-F0-9]{40}$/.test(value);
}
