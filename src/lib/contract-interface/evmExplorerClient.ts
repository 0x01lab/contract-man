import type { ExplorerApiConfig, ExplorerFetchParams } from "./types";

type EtherscanLikeResponse =
  | { status: "1"; message: "OK"; result: string }
  | { status: "0"; message: string; result: string };

const ETHERSCAN_V2_BASE_URL = "https://api.etherscan.io/v2/api";
const DEFAULT_EXPLORER_API_KEY =
  (typeof import.meta !== "undefined" && import.meta.env
    ? import.meta.env.VITE_ETHERSCAN_API_KEY
    : undefined) || undefined;

const DEFAULT_EXPLORERS: Record<string, ExplorerApiConfig> = {
  "1": {
    chainId: "1",
    name: "Etherscan",
    baseUrl: ETHERSCAN_V2_BASE_URL,
    moduleParam: "module",
    actionParam: "action",
    chainIdQueryParam: "chainid",
    requireApiKey: true,
    apiKey: DEFAULT_EXPLORER_API_KEY,
  },
  "11155111": {
    chainId: "11155111",
    name: "Etherscan (Sepolia)",
    baseUrl: ETHERSCAN_V2_BASE_URL,
    moduleParam: "module",
    actionParam: "action",
    chainIdQueryParam: "chainid",
    requireApiKey: true,
    apiKey: DEFAULT_EXPLORER_API_KEY,
  },
  "137": {
    chainId: "137",
    name: "PolygonScan",
    baseUrl: ETHERSCAN_V2_BASE_URL,
    moduleParam: "module",
    actionParam: "action",
    chainIdQueryParam: "chainid",
    requireApiKey: true,
    apiKey: DEFAULT_EXPLORER_API_KEY,
  },
  "56": {
    chainId: "56",
    name: "BscScan",
    baseUrl: ETHERSCAN_V2_BASE_URL,
    moduleParam: "module",
    actionParam: "action",
    chainIdQueryParam: "chainid",
    requireApiKey: true,
    apiKey: DEFAULT_EXPLORER_API_KEY,
  },
};

export class EvmExplorerClient {
  private explorers: Record<string, ExplorerApiConfig>;

  constructor(explorers: Record<string, ExplorerApiConfig> = DEFAULT_EXPLORERS) {
    this.explorers = explorers;
  }

  registerExplorer(config: ExplorerApiConfig) {
    this.explorers = {
      ...this.explorers,
      [config.chainId]: config,
    };
  }

  getExplorer(chainId: string) {
    return this.explorers[chainId];
  }

  async fetchAbi(params: ExplorerFetchParams): Promise<string> {
    const config = this.getExplorer(params.chainId);
    if (!config) {
      throw new Error(`No explorer configuration for chain ${params.chainId}`);
    }

    const url = new URL(config.baseUrl);
    const moduleParam = config.moduleParam ?? "module";
    const actionParam = config.actionParam ?? "action";
    url.searchParams.set(moduleParam, "contract");
    url.searchParams.set(actionParam, "getabi");
    url.searchParams.set("address", params.address);
    if (config.chainIdQueryParam) {
      url.searchParams.set(config.chainIdQueryParam, params.chainId);
    }
    const apiKey =
      params.apiKey ?? config.apiKey ?? DEFAULT_EXPLORER_API_KEY ?? "";
    if (config.requireApiKey && !apiKey) {
      throw new Error(
        `${config.name} requires an API key. Set VITE_ETHERSCAN_API_KEY or pass apiKey explicitly.`
      );
    }
    if (apiKey) {
      url.searchParams.set("apikey", apiKey);
    }

    const response = await fetch(url.toString(), {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(
        `Explorer request failed (${response.status} ${response.statusText})`
      );
    }

    const payload = (await response.json()) as EtherscanLikeResponse;
    if (payload.status === "0") {
      const resultMessage = (payload.result || payload.message || "").toLowerCase();
      if (config.requireApiKey && resultMessage.includes("api key")) {
        throw new Error(
          `${config.name} API key missing or invalid. Verify your VITE_ETHERSCAN_API_KEY or pass a valid apiKey.`
        );
      }
      throw new Error(payload.result || payload.message || "Explorer error");
    }

    return payload.result;
  }
}

export const defaultEvmExplorerClient = new EvmExplorerClient();
