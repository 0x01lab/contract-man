import { create } from "zustand";

import type {
  ContractConnection,
  ContractInterfaceSummary,
  ContractLoadStatus,
} from "@/types/contract";
import type { ContractInterfacePayload } from "@/lib/contract-interface";
import { contractInterfaceService } from "@/lib/contract-interface";

type ContractState = {
  activeContract?: ContractConnection;
  status: ContractLoadStatus;
  error?: string;
  interfacePayload?: ContractInterfacePayload;
  selectedFunctionSignature?: string;
  setActiveContract: (contract: ContractConnection) => void;
  updateInterface: (summary: ContractInterfaceSummary) => void;
  setStatus: (status: ContractLoadStatus) => void;
  setError: (message?: string) => void;
  clearActiveContract: () => void;
  fetchActiveContractInterface: (options?: { apiKey?: string }) => Promise<ContractInterfaceSummary | undefined>;
  applyManualInterface: (payload: ContractInterfacePayload) => void;
  selectFunction: (signature: string) => void;
};

const initialState: Pick<
  ContractState,
  "status" | "error" | "interfacePayload" | "selectedFunctionSignature"
> = {
  status: "idle",
  error: undefined,
  interfacePayload: undefined,
  selectedFunctionSignature: undefined,
};

export const useContractStore = create<ContractState>((set, get) => ({
  ...initialState,
  activeContract: undefined,
  setActiveContract: (contract) =>
    set({
      activeContract: {
        ...contract,
        lastAccessedAt: Date.now(),
      },
      status: "fetching",
      error: undefined,
      interfacePayload: undefined,
      selectedFunctionSignature: undefined,
    }),
  updateInterface: (summary) =>
    set((state) => {
      if (!state.activeContract) {
        return state;
      }
      return {
        ...state,
        activeContract: {
          ...state.activeContract,
          interface: {
            ...summary,
            fetchedAt: summary.fetchedAt ?? Date.now(),
          },
        },
        status: "ready",
        error: summary.errorMessage,
      };
    }),
  setStatus: (status) => set((state) => ({ ...state, status })),
  setError: (message) =>
    set((state) => ({
      ...state,
      error: message,
      status: message ? "error" : state.status,
    })),
  clearActiveContract: () =>
    set({ ...initialState, activeContract: undefined }),
  fetchActiveContractInterface: async (options) => {
    const active = get().activeContract;
    if (!active) {
      return undefined;
    }
    set((state) => ({
      ...state,
      status: "fetching",
      error: undefined,
    }));
    try {
      const result = await contractInterfaceService.fetchContractInterface({
        address: active.address,
        chainId: active.chainId,
        kind: active.kind,
        apiKey: options?.apiKey,
      });
      set((state) => {
        if (!state.activeContract) {
          return state;
        }
        return {
          ...state,
          activeContract: {
            ...state.activeContract,
            interface: result.summary,
          },
          interfacePayload: {
            raw: result.raw,
            format: result.format,
            source: result.source,
          },
          status: "ready",
          error: undefined,
          selectedFunctionSignature: undefined,
        };
      });
      return result.summary;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to load interface";
      set((state) => ({
        ...state,
        status: "error",
        error: message,
      }));
      throw error;
    }
  },
  applyManualInterface: (payload) => {
    const active = get().activeContract;
    if (!active) {
      return;
    }
    const result = contractInterfaceService.loadManualInterface({
      address: active.address,
      chainId: active.chainId,
      kind: active.kind,
      payload,
    });
    set((state) => {
      if (!state.activeContract) {
        return state;
      }
      return {
        ...state,
        activeContract: {
          ...state.activeContract,
          interface: result.summary,
        },
        interfacePayload: payload,
        status: "ready",
        error: undefined,
        selectedFunctionSignature: undefined,
      };
    });
  },
  selectFunction: (signature) =>
    set((state) => ({
      ...state,
      selectedFunctionSignature:
        state.selectedFunctionSignature === signature ? undefined : signature,
    })),
}));
