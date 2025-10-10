import { Code2 } from "lucide-react";

import {
  PanelContainer,
  PlaceholderCard,
} from "@/components/layout/panels/PanelScaffold";
import { FunctionList } from "@/components/layout/panels/FunctionList";
import { FunctionSummaryCard } from "@/components/layout/panels/FunctionSummaryCard";
import { useContractStore, useHistoryStore } from "@/stores";

export function FunctionWorkspacePanel() {
  const contract = useContractStore((state) => state.activeContract);
  const contractStatus = useContractStore((state) => state.status);
  const historyCount = useHistoryStore((state) => state.entries.length);
  const interfaceSummary = contract?.interface;

  const lines = contract
    ? [
        `Preparing calls for ${contract.displayName ?? contract.name ?? contract.address}.`,
        `Current status: ${contractStatus}.`,
        historyCount > 0
          ? `You have ${historyCount} historical call${historyCount > 1 ? "s" : ""} ready to replay.`
          : "Execute a function to populate history and code generation panels.",
        interfaceSummary
          ? `Interface parsed: ${interfaceSummary.functionCount ?? 0} functions (${interfaceSummary.readCount ?? 0} read / ${interfaceSummary.writeCount ?? 0} write).`
          : "Interface metadata will appear once ABI/IDL loads.",
      ]
    : [
        "Function inputs will appear here with type-safe validation once a contract is active.",
        "Use this workspace to craft read and write calls, review payloads, and prepare transactions.",
        "Connect a contract to unlock parameter builders and code generation.",
      ];

  return (
    <PanelContainer
      header={{
        title: "Function Workspace",
        description: "Build, validate, and execute read/write calls.",
        icon: <Code2 />,
      }}
    >
      <div className="space-y-4">
        {interfaceSummary ? (
          <FunctionSummaryCard
            total={interfaceSummary.functionCount ?? 0}
            readCount={interfaceSummary.readCount ?? 0}
            writeCount={interfaceSummary.writeCount ?? 0}
          />
        ) : null}
        <FunctionList />
        <PlaceholderCard
          title={contract ? "Ready when you are" : "Select a function to begin"}
          lines={lines}
        />
      </div>
    </PanelContainer>
  );
}
