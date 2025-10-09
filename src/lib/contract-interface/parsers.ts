import type { ContractInterfaceSummary } from "@/types/contract";

type AbiNode = {
  type: string;
  stateMutability?: string;
};

export type AbiParseResult = {
  parsed: unknown;
  summary: Pick<
    ContractInterfaceSummary,
    "functionCount" | "readCount" | "writeCount"
  >;
};

export function parseAbiSummary(raw: string): AbiParseResult {
  const parsed = JSON.parse(raw) as unknown;
  if (!Array.isArray(parsed)) {
    throw new Error("ABI must be an array");
  }

  const nodes = parsed as AbiNode[];
  const functions = nodes.filter((item) => item.type === "function");
  const readCount = functions.filter((fn) =>
    ["view", "pure"].includes(fn.stateMutability ?? "")
  ).length;
  const writeCount = functions.filter(
    (fn) => !["view", "pure"].includes(fn.stateMutability ?? "")
  ).length;

  return {
    parsed,
    summary: {
      functionCount: functions.length,
      readCount,
      writeCount,
    },
  };
}
