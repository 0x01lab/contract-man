import type { ExplorerApiConfig, ExplorerFetchParams } from "./types";

type EtherscanLikeResponse =
  | { status: "1"; message: "OK"; result: string }
  | { status: "0"; message: string; result: string };

const DEFAULT_EXPLORERS: Record<string, ExplorerApiConfig> = {
  "1": {
    chainId: "1",
    name: "Etherscan",
    baseUrl: "https://api.etherscan.io/api",
    moduleParam: "module",
    actionParam: "action",
  },
  "11155111": {
    chainId: "11155111",
    name: "Etherscan (Sepolia)",
    baseUrl: "https://api-sepolia.etherscan.io/api",
    moduleParam: "module",
    actionParam: "action",
  },
  "137": {
    chainId: "137",
    name: "PolygonScan",
    baseUrl: "https://api.polygonscan.com/api",
    moduleParam: "module",
    actionParam: "action",
  },
  "56": {
    chainId: "56",
    name: "BscScan",
    baseUrl: "https://api.bscscan.com/api",
    moduleParam: "module",
    actionParam: "action",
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
    if (params.apiKey ?? config.apiKey) {
      url.searchParams.set("apikey", params.apiKey ?? config.apiKey ?? "");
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
      throw new Error(payload.result || payload.message || "Explorer error");
    }

    return payload.result;
  }
}

export const defaultEvmExplorerClient = new EvmExplorerClient();
