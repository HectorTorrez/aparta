import { Platform, Share } from "react-native";
import { buildReportSummary, type Report } from "../domain/reports";
import type { ToastTone } from "../state/ToastProvider";

const isAbort = (error: unknown) =>
  error instanceof Error && error.name === "AbortError";

export async function shareReportSummary(
  storeName: string,
  report: Report,
  day: string,
  notify: (message: string, tone?: ToastTone) => void,
) {
  const message = buildReportSummary(storeName, report, day);
  try {
    if (Platform.OS === "web") {
      if (navigator.share) {
        await navigator.share({ title: "Reporte del negocio", text: message });
        return;
      }
      await navigator.clipboard.writeText(message);
      notify("Reporte copiado al portapapeles.");
      return;
    }
    await Share.share({ message });
  } catch (error) {
    if (isAbort(error)) return;
    notify("No se pudo compartir el reporte. Inténtalo de nuevo.", "error");
  }
}
