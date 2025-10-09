import type { ChainKind } from "./chain";

export type InterfaceFormat = "abi" | "idl";
export type InterfaceSource = "explorer" | "uploaded" | "manual";

export type ContractInterfaceSummary = {
  format: InterfaceFormat;
  source: InterfaceSource;
  version?: string;
  fetchedAt?: number;
  functionCount?: number;
  readCount?: number;
  writeCount?: number;
  errorMessage?: string;
};

export type ContractConnection = {
  address: string;
  chainId: string;
  kind: ChainKind;
  name?: string;
  displayName?: string;
  interface?: ContractInterfaceSummary;
  lastAccessedAt?: number;
};

export type ContractLoadStatus = "idle" | "fetching" | "ready" | "error";
