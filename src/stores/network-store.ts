import { create } from "zustand";

import type { ChainConfig, RpcEndpoint } from "@/types/chain";

const DEFAULT_CHAINS: ChainConfig[] = [
  {
    id: "1",
    name: "Ethereum",
    kind: "EVM",
    network: "mainnet",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: ["https://rpc.ankr.com/eth"],
    explorerUrl: "https://etherscan.io",
  },
  {
    id: "11155111",
    name: "Ethereum Sepolia",
    kind: "EVM",
    network: "sepolia",
    nativeCurrency: { name: "Sepolia Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: ["https://rpc.ankr.com/eth_sepolia"],
    explorerUrl: "https://sepolia.etherscan.io",
  },
  {
    id: "137",
    name: "Polygon",
    kind: "EVM",
    network: "mainnet",
    nativeCurrency: { name: "Matic", symbol: "MATIC", decimals: 18 },
    rpcUrls: ["https://polygon-rpc.com"],
    explorerUrl: "https://polygonscan.com",
  },
  {
    id: "56",
    name: "BNB Chain",
    kind: "EVM",
    network: "mainnet",
    nativeCurrency: { name: "BNB", symbol: "BNB", decimals: 18 },
    rpcUrls: ["https://bsc-dataseed.binance.org"],
    explorerUrl: "https://bscscan.com",
  },
  {
    id: "solana-mainnet-beta",
    name: "Solana",
    kind: "SOLANA",
    network: "mainnet-beta",
    nativeCurrency: { name: "Solana", symbol: "SOL", decimals: 9 },
    rpcUrls: ["https://api.mainnet-beta.solana.com"],
    explorerUrl: "https://explorer.solana.com",
  },
  {
    id: "solana-devnet",
    name: "Solana Devnet",
    kind: "SOLANA",
    network: "devnet",
    nativeCurrency: { name: "Solana", symbol: "SOL", decimals: 9 },
    rpcUrls: ["https://api.devnet.solana.com"],
    explorerUrl: "https://explorer.solana.com/?cluster=devnet",
  },
];

const defaultRpcEndpoints = DEFAULT_CHAINS.reduce<Record<string, RpcEndpoint>>(
  (acc, chain) => {
    const url = chain.rpcUrls[0] ?? "";
    if (url) {
      acc[chain.id] = {
        chainId: chain.id,
        url,
        label: chain.name,
        source: "default",
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
    }
    return acc;
  },
  {}
);

type NetworkState = {
  chains: ChainConfig[];
  activeChainId: string;
  rpcEndpoints: Record<string, RpcEndpoint>;
  setActiveChainId: (chainId: string) => void;
  setRpcEndpoint: (chainId: string, endpoint: RpcEndpoint) => void;
  resetRpcEndpoint: (chainId: string) => void;
  registerChain: (chain: ChainConfig) => void;
};

export const useNetworkStore = create<NetworkState>((set) => ({
  chains: DEFAULT_CHAINS,
  activeChainId: DEFAULT_CHAINS[0]?.id ?? "",
  rpcEndpoints: defaultRpcEndpoints,
  setActiveChainId: (chainId) => set({ activeChainId: chainId }),
  setRpcEndpoint: (chainId, endpoint) =>
    set((state) => ({
      rpcEndpoints: {
        ...state.rpcEndpoints,
        [chainId]: {
          ...endpoint,
          chainId,
          updatedAt: Date.now(),
        },
      },
    })),
  resetRpcEndpoint: (chainId) =>
    set((state) => {
      const fallback = defaultRpcEndpoints[chainId];
      if (!fallback) {
        return state;
      }
      return {
        rpcEndpoints: {
          ...state.rpcEndpoints,
          [chainId]: { ...fallback, updatedAt: Date.now() },
        },
      };
    }),
  registerChain: (chain) =>
    set((state) => {
      const exists = state.chains.some((item) => item.id === chain.id);
      if (exists) {
        return state;
      }
      const rpc =
        state.rpcEndpoints[chain.id] ?? {
          chainId: chain.id,
          url: chain.rpcUrls[0] ?? "",
          label: chain.name,
          source: "default",
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
      return {
        chains: [...state.chains, chain],
        rpcEndpoints: {
          ...state.rpcEndpoints,
          [chain.id]: rpc,
        },
      };
    }),
}));
