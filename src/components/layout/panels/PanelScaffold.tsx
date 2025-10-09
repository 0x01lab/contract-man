import { type PropsWithChildren, type ReactNode } from "react";

import { Archive } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export type PanelHeaderProps = {
  title: string;
  description?: string;
  icon?: ReactNode;
};

const panelPadding = "px-5 pb-6 pt-4";
const panelHeaderClasses =
  "flex items-center gap-2 border-b border-border/80 bg-card/70 px-5 py-3 backdrop-blur";

export function PanelContainer({
  children,
  header,
}: PropsWithChildren<{ header: PanelHeaderProps }>) {
  return (
    <section className="flex h-full flex-col">
      <div className={panelHeaderClasses}>
        {header.icon ? (
          <div className="text-muted-foreground">{header.icon}</div>
        ) : null}
        <div>
          <p className="text-sm font-medium leading-none">{header.title}</p>
          {header.description ? (
            <p className="text-xs text-muted-foreground">
              {header.description}
            </p>
          ) : null}
        </div>
      </div>
      <div className={cn("flex flex-1 flex-col overflow-hidden", panelPadding)}>
        <div className="flex-1 overflow-y-auto">
          <div className="h-full">{children}</div>
        </div>
      </div>
    </section>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  icon,
}: {
  title: string;
  description?: string;
  actionLabel?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 rounded-lg border border-dashed border-border/80 bg-background/60 p-6 text-center">
      <div className="flex size-12 items-center justify-center rounded-full border border-border/60 bg-card text-muted-foreground">
        {icon ?? <Archive className="size-5" />}
      </div>
      <div className="space-y-1">
        <p className="text-base font-medium">{title}</p>
        {description ? (
          <p className="text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actionLabel ? (
        <Button variant="secondary" size="sm">
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}

export function PlaceholderCard({
  title,
  lines,
}: {
  title: string;
  lines: string[];
}) {
  return (
    <div className="flex h-full flex-col justify-center gap-4 rounded-lg border border-dashed border-border/70 bg-background/70 p-6 text-start">
      <h3 className="text-base font-semibold">{title}</h3>
      <ul className="space-y-2 text-sm text-muted-foreground">
        {lines.map((line) => (
          <li key={line} className="flex items-start gap-2">
            <span className="mt-1 size-1.5 rounded-full bg-primary/60" />
            <span>{line}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
