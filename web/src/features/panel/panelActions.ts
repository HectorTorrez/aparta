import { createContext, use } from "react";

export type PanelDialog =
  | { kind: "search" }
  | { kind: "collect" }
  | { kind: "client" }
  | { kind: "payment"; id: string }
  | { kind: "share"; id: string }
  | { kind: "product"; id: string };

export type PanelActions = {
  open: (dialog: PanelDialog) => void;
  deliver: (id: string) => void;
};

export const PanelActionsContext = createContext<PanelActions | null>(null);

export function usePanelActions() {
  const actions = use(PanelActionsContext);
  if (!actions)
    throw new Error("usePanelActions necesita PanelActionsProvider");
  return actions;
}
