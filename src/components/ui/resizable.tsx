import * as React from "react";
import {
  Panel,
  PanelGroup,
  PanelResizeHandle,
} from "react-resizable-panels";

import { cn } from "@/lib/utils";

const ResizablePanelGroup = React.forwardRef<
  React.ElementRef<typeof PanelGroup>,
  React.ComponentPropsWithoutRef<typeof PanelGroup>
>(({ className, ...props }, ref) => (
  <PanelGroup
    ref={ref}
    className={cn(
      "flex h-full w-full data-[panel-group-direction=vertical]:flex-col",
      className
    )}
    {...props}
  />
));
ResizablePanelGroup.displayName = "ResizablePanelGroup";

const ResizablePanel = React.forwardRef<
  React.ElementRef<typeof Panel>,
  React.ComponentPropsWithoutRef<typeof Panel>
>(({ className, ...props }, ref) => (
  <Panel
    ref={ref}
    className={cn("relative flex h-full w-full flex-col", className)}
    {...props}
  />
));
ResizablePanel.displayName = "ResizablePanel";

const ResizableHandle = React.forwardRef<
  React.ElementRef<typeof PanelResizeHandle>,
  React.ComponentPropsWithoutRef<typeof PanelResizeHandle> & {
    withHandle?: boolean;
  }
>(({ className, withHandle, ...props }, ref) => (
  <PanelResizeHandle
    ref={ref}
    className={cn(
      "group flex items-center justify-center bg-border/50 transition-colors hover:bg-border focus-visible:bg-border",
      "data-[panel-group-direction=vertical]:h-1 data-[panel-group-direction=horizontal]:w-1",
      withHandle &&
        "data-[panel-group-direction=vertical]:my-0.5 data-[panel-group-direction=horizontal]:mx-0.5",
      className
    )}
    {...props}
  >
    {withHandle ? (
      <div className="flex h-8 w-1 items-center justify-center rounded-full border border-border bg-background shadow-sm">
        <div className="h-4 w-px bg-border group-hover:bg-primary" />
      </div>
    ) : null}
  </PanelResizeHandle>
));
ResizableHandle.displayName = "ResizableHandle";

export { ResizableHandle, ResizablePanel, ResizablePanelGroup };
