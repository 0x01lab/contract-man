import { create } from "zustand";

type WalletStatus = "disconnected" | "connecting" | "connected" | "error";

type WalletState = {
  status: WalletStatus;
  address?: string;
  connectorName?: string;
  chainId?: string;
  error?: string;
  setStatus: (status: WalletStatus) => void;
  setAccount: (payload: { address?: string; chainId?: string }) => void;
  setConnector: (connector?: string) => void;
  setError: (message?: string) => void;
  reset: () => void;
};

const initialState: Pick<
  WalletState,
  "status" | "address" | "connectorName" | "chainId" | "error"
> = {
  status: "disconnected",
  address: undefined,
  connectorName: undefined,
  chainId: undefined,
  error: undefined,
};

export const useWalletStore = create<WalletState>((set) => ({
  ...initialState,
  setStatus: (status) =>
    set((state) => ({
      ...state,
      status,
      error: status === "error" ? state.error : undefined,
    })),
  setAccount: ({ address, chainId }) =>
    set((state) => ({
      ...state,
      address,
      chainId: chainId ?? state.chainId,
    })),
  setConnector: (connectorName) =>
    set((state) => ({
      ...state,
      connectorName,
    })),
  setError: (message) =>
    set((state) => ({
      ...state,
      error: message,
      status: message ? "error" : state.status,
    })),
  reset: () => set(initialState),
}));
