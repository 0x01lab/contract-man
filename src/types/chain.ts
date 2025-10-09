export type ChainKind = "EVM" | "SOLANA";

export type ChainConfig = {
  id: string;
  name: string;
  kind: ChainKind;
  network: string;
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
  rpcUrls: string[];
  explorerUrl?: string;
  icon?: string;
};

export type RpcEndpointSource = "default" | "user" | "remote";

export type RpcEndpoint = {
  chainId: string;
  url: string;
  label?: string;
  source: RpcEndpointSource;
  createdAt?: number;
  updatedAt?: number;
};
