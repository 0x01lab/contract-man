import { create } from "zustand";

import type {
  CallTrace,
  TraceStep,
  TraceStepStatus,
  TraceSummary,
} from "@/types/trace";

type TraceState = {
  traces: Record<string, CallTrace>;
  activeTraceId?: string;
  startTrace: (trace: CallTrace) => void;
  appendStep: (traceId: string, step: TraceStep) => void;
  updateStepStatus: (
    traceId: string,
    stepId: string,
    status: TraceStepStatus,
    payload?: Partial<TraceStep>
  ) => void;
  completeTrace: (traceId: string, summary: Partial<TraceSummary>) => void;
  clearTrace: (traceId: string) => void;
  clearAll: () => void;
};

export const useTraceStore = create<TraceState>((set) => ({
  traces: {},
  activeTraceId: undefined,
  startTrace: (trace) =>
    set((state) => ({
      traces: {
        ...state.traces,
        [trace.id]: trace,
      },
      activeTraceId: trace.id,
    })),
  appendStep: (traceId, step) =>
    set((state) => {
      const existing = state.traces[traceId];
      if (!existing) {
        return state;
      }
      const nextSteps = [...existing.steps, step];
      return {
        traces: {
          ...state.traces,
          [traceId]: {
            ...existing,
            steps: nextSteps,
            summary: {
              ...existing.summary,
              status: step.status,
            },
          },
        },
        activeTraceId: traceId,
      };
    }),
  updateStepStatus: (traceId, stepId, status, payload) =>
    set((state) => {
      const existing = state.traces[traceId];
      if (!existing) {
        return state;
      }
      const nextSteps = existing.steps.map((step) =>
        step.id === stepId
          ? {
              ...step,
              ...payload,
              status,
              updatedAt: Date.now(),
            }
          : step
      );
      return {
        traces: {
          ...state.traces,
          [traceId]: {
            ...existing,
            steps: nextSteps,
          },
        },
      };
    }),
  completeTrace: (traceId, summaryPatch) =>
    set((state) => {
      const existing = state.traces[traceId];
      if (!existing) {
        return state;
      }
      return {
        traces: {
          ...state.traces,
          [traceId]: {
            ...existing,
            summary: {
              ...existing.summary,
              ...summaryPatch,
              status: summaryPatch.status ?? existing.summary.status,
              finishedAt: summaryPatch.finishedAt ?? Date.now(),
            },
          },
        },
        activeTraceId: traceId,
      };
    }),
  clearTrace: (traceId) =>
    set((state) => {
      const rest = { ...state.traces };
      delete rest[traceId];
      return {
        traces: rest,
        activeTraceId:
          state.activeTraceId === traceId ? undefined : state.activeTraceId,
      };
    }),
  clearAll: () => ({ traces: {}, activeTraceId: undefined }),
}));
