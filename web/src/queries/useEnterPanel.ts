import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { takeProIntent } from "@/lib/browser";

export function useEnterPanel() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return async (destination?: string) => {
    queryClient.clear();
    const wantsPro = takeProIntent();
    if (destination) await navigate({ href: destination, replace: true });
    else await navigate({ to: wantsPro ? "/pro" : "/resumen", replace: true });
  };
}
