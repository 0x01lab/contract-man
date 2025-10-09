export type TraceStepStatus = "pending" | "success" | "error";

export type TraceStep = {
  id: string;
  label: string;
  status: TraceStepStatus;
  createdAt: number;
  updatedAt: number;
  description?: string;
  payload?: unknown;
  error?: {
    message: string;
    code?: string | number;
    stack?: string;
  };
};

export type TraceSummary = {
  status: TraceStepStatus | "idle";
  durationMs?: number;
  startedAt?: number;
  finishedAt?: number;
  chainId?: string;
  contractAddress?: string;
  functionSignature?: string;
};

export type CallTrace = {
  id: string;
  steps: TraceStep[];
  summary: TraceSummary;
};
