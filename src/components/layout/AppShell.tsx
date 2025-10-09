import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";

import { StatusBar } from "@/components/layout/StatusBar";
import { TopNav } from "@/components/layout/TopNav";
import { ContractExplorerPanel } from "@/components/layout/panels/ContractExplorerPanel";
import { FunctionWorkspacePanel } from "@/components/layout/panels/FunctionWorkspacePanel";
import { InspectorPanel } from "@/components/layout/panels/InspectorPanel";

export function AppShell() {
  return (
    <div className="flex h-svh min-h-[720px] flex-col bg-background text-foreground">
      <TopNav />
      <div className="flex flex-1 overflow-hidden">
        <ResizablePanelGroup
          direction="horizontal"
          className="flex-1 overflow-hidden"
        >
          <ResizablePanel
            defaultSize={26}
            minSize={18}
            className="border-r border-border/80 bg-card"
          >
            <ContractExplorerPanel />
          </ResizablePanel>
          <ResizableHandle className="bg-transparent" withHandle />
          <ResizablePanel
            defaultSize={48}
            minSize={32}
            className="border-r border-border/80 bg-background"
          >
            <FunctionWorkspacePanel />
          </ResizablePanel>
          <ResizableHandle className="bg-transparent" withHandle />
          <ResizablePanel defaultSize={26} minSize={20} className="bg-card">
            <InspectorPanel />
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
      <StatusBar />
    </div>
  );
}
