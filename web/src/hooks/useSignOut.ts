import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback } from "react";
import { errorMessage } from "@/lib/errors";
import { notify } from "@/lib/toast";
import { logout } from "@/server/auth.functions";

export function useLeavePanel() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return useCallback(async () => {
    await navigate({ to: "/", replace: true });
    queryClient.clear();
  }, [navigate, queryClient]);
}

export function useSignOut() {
  const endSession = useServerFn(logout);
  const leave = useLeavePanel();
  return useCallback(async () => {
    try {
      await endSession();
      await leave();
      notify("Cerraste sesión.");
    } catch (cause) {
      notify(errorMessage(cause, "No pudimos cerrar tu sesión."), "error");
    }
  }, [endSession, leave]);
}
