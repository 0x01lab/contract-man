export type CallDirection = "read" | "write";

export type ExecutionStatus = "pending" | "success" | "error";

export type HistoryEntry = {
  id: string;
  chainId: string;
  contractAddress: string;
  contractName?: string;
  functionSignature: string;
  direction: CallDirection;
  createdAt: number;
  updatedAt: number;
  status: ExecutionStatus;
  parametersPreview?: Record<string, unknown>;
  resultPreview?: unknown;
  favorite?: boolean;
};
