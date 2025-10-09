import { Shield } from "lucide-react";

import {
  PanelContainer,
  PlaceholderCard,
} from "@/components/layout/panels/PanelScaffold";
import { statusBadgeClass } from "@/components/layout/utils";
import { cn } from "@/lib/utils";
import { useHistoryStore, useTraceStore } from "@/stores";

export function InspectorPanel() {
  const traceId = useTraceStore((state) => state.activeTraceId);
  const trace = useTraceStore((state) =>
    state.activeTraceId ? state.traces[state.activeTraceId] : undefined
  );
  const traceStatus = trace?.summary.status ?? "idle";
  const selectedHistoryEntry = useHistoryStore((state) =>
    state.entries.find((entry) => entry.id === state.selectedEntryId)
  );

  if (trace && traceId) {
    return (
      <PanelContainer
        header={{
          title: "Inspector",
          description: "Review responses, traces, and generated snippets.",
          icon: <Shield />,
        }}
      >
        <TraceSummaryCard
          functionSignature={
            trace.summary.functionSignature ?? selectedHistoryEntry?.functionSignature
          }
          status={traceStatus}
          stepCount={trace.steps.length}
        />
      </PanelContainer>
    );
  }

  const lines = selectedHistoryEntry
    ? [
        `Select a trace for ${selectedHistoryEntry.functionSignature} to inspect data.`,
        "Trace data will appear here after executing the call again.",
      ]
    : [
        "Call results, traces, and generated snippets will land here.",
        "Switch between JSON output, logs, and trace views once a call is executed.",
      ];

  return (
    <PanelContainer
      header={{
        title: "Inspector",
        description: "Review responses, traces, and generated snippets.",
        icon: <Shield />,
      }}
    >
      <PlaceholderCard title="Awaiting execution" lines={lines} />
    </PanelContainer>
  );
}

function TraceSummaryCard({
  functionSignature,
  status,
  stepCount,
}: {
  functionSignature?: string;
  status: string;
  stepCount: number;
}) {
  const statusLabel = status;

  return (
    <div className="space-y-4 rounded-lg border border-border/70 bg-background/70 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold">
            {functionSignature ?? "Latest execution"}
          </p>
          <p className="text-xs text-muted-foreground">
            {stepCount} trace step{stepCount === 1 ? "" : "s"} captured
          </p>
        </div>
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-xs font-medium capitalize",
            statusBadgeClass(status)
          )}
        >
          {statusLabel}
        </span>
      </div>
      <div className="rounded-md border border-dashed border-border/60 bg-background/60 p-3 text-xs text-muted-foreground">
        Detailed result, logs, and trace visualization will appear here. Use the
        execution pipeline to inspect each stage.
      </div>
    </div>
  );
}
