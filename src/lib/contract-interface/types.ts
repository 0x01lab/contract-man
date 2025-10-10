import type { ChainKind } from "@/types/chain";
import type {
  ContractInterfaceSummary,
  InterfaceFormat,
  InterfaceSource,
} from "@/types/contract";

export type ExplorerApiConfig = {
  chainId: string;
  name: string;
  baseUrl: string;
  moduleParam?: string;
  actionParam?: string;
  chainIdQueryParam?: string;
  requireApiKey?: boolean;
  apiKey?: string;
  rateLimitPerSecond?: number;
};

export type FetchContractOptions = {
  address: string;
  chainId: string;
  kind: ChainKind;
};

export type ExplorerFetchParams = FetchContractOptions & {
  apiKey?: string;
};

export type ContractInterfacePayload = {
  raw: string;
  format: InterfaceFormat;
  source: InterfaceSource;
};

export type ContractInterfaceResult = ContractInterfacePayload & {
  summary: ContractInterfaceSummary;
};

export type ManualInterfaceInput = {
  address: string;
  chainId: string;
  kind: ChainKind;
  payload: ContractInterfacePayload;
};
