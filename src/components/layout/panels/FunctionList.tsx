import { useMemo } from "react";

import { BadgeCheck, CircleDot } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useContractStore } from "@/stores";

type AbiNode = {
  type?: string;
  name?: string;
  inputs?: { type?: string }[];
  stateMutability?: string;
};

type CategorisedFunctions = {
  read: FunctionItem[];
  write: FunctionItem[];
};

type FunctionItem = {
  name: string;
  signature: string;
  stateMutability?: string;
};

export function FunctionList() {
  const payload = useContractStore((state) => state.interfacePayload);
  const selectedSignature = useContractStore(
    (state) => state.selectedFunctionSignature
  );
  const selectFunction = useContractStore((state) => state.selectFunction);

  const result = useMemo(() => {
    if (!payload) {
      return { read: [], write: [], error: "" } as CategorisedFunctions & {
        error: string;
      };
    }
    if (payload.format !== "abi") {
      return {
        read: [],
        write: [],
        error: "Function parsing for this format is not supported yet.",
      };
    }
    try {
      const parsed = JSON.parse(payload.raw) as AbiNode[];
      const functions = parsed.filter((node) => node.type === "function");
      const categorised: CategorisedFunctions = {
        read: [],
        write: [],
      };
      for (const fn of functions) {
        if (!fn.name) {
          continue;
        }
        const signature = buildSignature(fn);
        const item: FunctionItem = {
          name: fn.name,
          signature,
          stateMutability: fn.stateMutability,
        };
        const isRead = ["view", "pure"].includes(fn.stateMutability ?? "");
        if (isRead) {
          categorised.read.push(item);
        } else {
          categorised.write.push(item);
        }
      }
      return { ...categorised, error: "" };
    } catch {
      return {
        read: [],
        write: [],
        error: "Failed to parse ABI JSON.",
      };
    }
  }, [payload]);

  if (!payload) {
    return (
      <div className="rounded-lg border border-dashed border-border/70 bg-background/70 p-4 text-sm text-muted-foreground">
        Load a contract interface to browse available functions.
      </div>
    );
  }

  if (result.error) {
    return (
      <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
        {result.error}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <FunctionSection
        title="Read functions"
        emptyText="No read functions detected."
        items={result.read}
        selectedSignature={selectedSignature}
        onSelect={selectFunction}
      />
      <FunctionSection
        title="Write functions"
        emptyText="No write functions detected."
        items={result.write}
        selectedSignature={selectedSignature}
        onSelect={selectFunction}
      />
    </div>
  );
}

function FunctionSection({
  title,
  emptyText,
  items,
  selectedSignature,
  onSelect,
}: {
  title: string;
  emptyText: string;
  items: FunctionItem[];
  selectedSignature?: string;
  onSelect: (signature: string) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {title}
        </p>
        <span className="text-xs text-muted-foreground">{items.length}</span>
      </div>
      {items.length === 0 ? (
        <p className="rounded-md border border-dashed border-border/60 bg-background/60 p-3 text-xs text-muted-foreground">
          {emptyText}
        </p>
      ) : (
        <div className="grid gap-2">
          {items.map((item) => (
            <FunctionRow
              key={item.signature}
              item={item}
              isSelected={item.signature === selectedSignature}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function FunctionRow({
  item,
  isSelected,
  onSelect,
}: {
  item: FunctionItem;
  isSelected: boolean;
  onSelect: (signature: string) => void;
}) {
  const Icon = isSelected ? BadgeCheck : CircleDot;

  return (
    <Button
      type="button"
      variant={isSelected ? "secondary" : "ghost"}
      size="sm"
      className="h-auto flex-col items-start justify-start gap-1 whitespace-normal"
      onClick={() => onSelect(item.signature)}
    >
      <div className="flex items-center gap-2 text-sm font-medium">
        <Icon className="size-3" />
        <span className="truncate">{item.name}</span>
      </div>
      <span className="truncate text-xs text-muted-foreground">
        {item.signature}
      </span>
    </Button>
  );
}

function buildSignature(fn: AbiNode) {
  const params = (fn.inputs ?? [])
    .map((input) => input.type ?? "unknown")
    .join(",");
  return `${fn.name ?? "unknown"}(${params})`;
}
