import { FormEvent, useState } from "react";

import { Loader2, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { shortenAddress } from "@/components/layout/utils";
import { useContractStore, useNetworkStore } from "@/stores";

type FormStatus = "idle" | "submitting";

export function ContractConnectionForm() {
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
      setFormError("请选择要连接的链网络");
      return;
    }
    const value = address.trim();
    if (!value) {
      setFormError("请输入合约地址");
      return;
    }
    if (activeChain.kind === "EVM" && !isValidEvmAddress(value)) {
      setFormError("请输入有效的 EVM 合约地址（0x 开头的 42 个字符）");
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
        error instanceof Error ? error.message : "合约接口获取失败"
      );
    } finally {
      setStatus("idle");
    }
  };

  const handleManualUploadClick = () => {
    setFormError("手动上传 ABI/IDL 功能即将上线");
  };

  return (
    <form className="space-y-3 rounded-lg border border-border/70 bg-background/70 p-4" onSubmit={handleSubmit}>
      <div className="space-y-1.5">
        <label htmlFor="contract-address" className="text-xs font-medium text-muted-foreground">
          合约地址 / Program ID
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
              解析中...
            </>
          ) : (
            "加载接口"
          )}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={handleManualUploadClick}
        >
          <Upload className="size-4" />
          手动上传
        </Button>
        {activeChain ? (
          <p className="text-xs text-muted-foreground">
            当前链：{activeChain.name} · {activeChain.kind}
          </p>
        ) : (
          <p className="text-xs text-destructive">请选择链网络后再连接</p>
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
