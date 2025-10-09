import { TimedCache } from "./cache";
import { defaultEvmExplorerClient, EvmExplorerClient } from "./evmExplorerClient";
import { parseAbiSummary } from "./parsers";
import type {
  ContractInterfacePayload,
  ContractInterfaceResult,
  ExplorerApiConfig,
  FetchContractOptions,
  ManualInterfaceInput,
} from "./types";

type ServiceOptions = {
  cacheTtlMs?: number;
  explorerClient?: EvmExplorerClient;
  explorerConfigs?: Record<string, ExplorerApiConfig>;
};

const DEFAULT_TTL = 5 * 60 * 1000;

export class ContractInterfaceService {
  private cache: TimedCache<ContractInterfaceResult>;
  private explorerClient: EvmExplorerClient;

  constructor(options: ServiceOptions = {}) {
    this.cache = new TimedCache<ContractInterfaceResult>(
      options.cacheTtlMs ?? DEFAULT_TTL
    );
    this.explorerClient =
      options.explorerClient ??
      (options.explorerConfigs
        ? new EvmExplorerClient(options.explorerConfigs)
        : defaultEvmExplorerClient);
  }

  async fetchContractInterface(
    options: FetchContractOptions & { apiKey?: string }
  ): Promise<ContractInterfaceResult> {
    const cacheKey = this.getCacheKey(options);
    const cached = this.cache.get(cacheKey);
    if (cached) {
      return cached;
    }

    if (options.kind === "EVM") {
      const raw = await this.explorerClient.fetchAbi(options);
      const payload: ContractInterfacePayload = {
        raw,
        format: "abi",
        source: "explorer",
      };
      const result = this.buildResult(payload);
      this.cache.set(cacheKey, result);
      return result;
    }

    throw new Error(`Automatic fetch not implemented for ${options.kind}`);
  }

  loadManualInterface(input: ManualInterfaceInput): ContractInterfaceResult {
    const result = this.buildResult(input.payload);
    const cacheKey = this.getCacheKey(input);
    this.cache.set(cacheKey, result);
    return result;
  }

  clearCache() {
    this.cache.clear();
  }

  private buildResult(
    payload: ContractInterfacePayload
  ): ContractInterfaceResult {
    const fetchedAt = Date.now();

    if (payload.format === "abi") {
      const { summary } = parseAbiSummary(payload.raw);
      return {
        ...payload,
        summary: {
          format: payload.format,
          source: payload.source,
          fetchedAt,
          ...summary,
        },
      };
    }

    return {
      ...payload,
      summary: {
        format: payload.format,
        source: payload.source,
        fetchedAt,
      },
    };
  }

  private getCacheKey(options: { chainId: string; address: string }) {
    return `${options.chainId}:${options.address.toLowerCase()}`;
  }
}

export const contractInterfaceService = new ContractInterfaceService();
