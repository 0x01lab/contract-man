import { ChangeEvent, FormEvent, useRef, useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useContractStore } from "@/stores";
import type { InterfaceFormat } from "@/types";

type ManualInterfaceDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function ManualInterfaceDialog({
  open,
  onOpenChange,
}: ManualInterfaceDialogProps) {
  const applyManualInterface = useContractStore(
    (state) => state.applyManualInterface
  );
  const activeContract = useContractStore((state) => state.activeContract);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [format, setFormat] = useState<InterfaceFormat>("abi");
  const [rawInput, setRawInput] = useState("");
  const [error, setError] = useState<string>();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(undefined);

    if (!activeContract) {
      setError("Connect a contract before uploading an interface.");
      return;
    }
    const trimmed = rawInput.trim();
    if (!trimmed) {
      setError("Paste ABI/IDL JSON before submitting.");
      return;
    }

    try {
      JSON.parse(trimmed);
    } catch {
      setError("Provided content is not valid JSON.");
      return;
    }

    applyManualInterface({
      raw: trimmed,
      format,
      source: "uploaded",
    });
    setRawInput("");
    onOpenChange(false);
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    try {
      const text = await file.text();
      setRawInput(text);
      setError(undefined);
    } catch {
      setError("Failed to read the selected file.");
    }
  };

  const handleLoadSample = () => {
    setRawInput(
      JSON.stringify(
        [
          {
            inputs: [],
            name: "example",
            outputs: [],
            stateMutability: "view",
            type: "function",
          },
        ],
        null,
        2
      )
    );
    setFormat("abi");
  };

  const handleDialogChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setError(undefined);
      setRawInput("");
      setFormat("abi");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleDialogChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Upload ABI / IDL</DialogTitle>
          <DialogDescription>
            Paste JSON or upload a file to override the contract interface. This
            will replace data fetched from explorers.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <label
              htmlFor="interface-format"
              className="text-xs font-medium text-muted-foreground"
            >
              Format
            </label>
            <select
              id="interface-format"
              value={format}
              onChange={(event) =>
                setFormat(event.target.value as InterfaceFormat)
              }
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <option value="abi">ABI (EVM)</option>
              <option value="idl">IDL (Solana)</option>
            </select>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="interface-json"
                className="text-xs font-medium text-muted-foreground"
              >
                Interface JSON
              </label>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleLoadSample}
                >
                  Load sample
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Choose file
                </Button>
              </div>
            </div>
            <textarea
              id="interface-json"
              value={rawInput}
              onChange={(event) => setRawInput(event.target.value)}
              className="min-h-[160px] w-full rounded-md border border-border bg-background p-3 font-mono text-xs leading-relaxed focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              placeholder="Paste ABI or IDL JSON here"
            />
          </div>
          {error ? <p className="text-xs text-destructive">{error}</p> : null}
          <DialogFooter>
            <Button type="submit" size="sm">
              Apply interface
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
