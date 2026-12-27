import type { ReportBucket } from "@domain/reports";
import { barY, defineChart } from "@tanstack/charts";
import { Chart } from "@tanstack/charts/react";
import { scaleBand } from "@tanstack/charts/scales/band";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { count, money } from "@utils/format";
import { useMemo, useState } from "react";
import { CHART_HEIGHT } from "./ReportCard";

const axisMoney = (value: number) => `$${count(value)}`;

export function CollectionChart({
  series,
  peak,
}: {
  series: readonly ReportBucket[];
  peak: ReportBucket | null;
}) {
  const [selectedKey, setSelectedKey] = useState<string>();
  const definition = useMemo(() => {
    const labels = new Map(series.map((bucket) => [bucket.key, bucket.label]));
    return defineChart({
      marks: [
        barY(series, {
          id: "cobrado",
          x: "key",
          y: "collected",
          key: "key",
          fill: "currentColor",
          inset: 2,
          maxThickness: 56,
        }),
      ],
      scales: {
        x: {
          scale: () => scaleBand<string>().padding(0.16),
          axis: {
            line: false,
            ticks: { size: 0, format: (key: string) => labels.get(key) ?? "" },
          },
        },
        y: {
          scale: scaleLinear,
          nice: true,
          grid: true,
          axis: {
            line: false,
            ticks: { size: 0, count: 4, format: axisMoney },
          },
        },
      },
    });
  }, [series]);
  const selected = series.find((bucket) => bucket.key === selectedKey);
  const shown = selected ?? peak;
  return (
    <div>
      <p className="mb-3 min-h-6 text-muted-foreground" aria-live="polite">
        {shown && (
          <>
            {!selected && "Lo más alto, "}
            {shown.detailLabel}:{" "}
            <span className="font-semibold text-foreground tabular-nums">
              {money(shown.collected)}
            </span>
          </>
        )}
      </p>
      <Chart
        definition={definition}
        height={CHART_HEIGHT}
        initialWidth={640}
        ariaLabel="Cobrado por periodo"
        onFocusChange={(point) => setSelectedKey(point?.datum.key)}
      />
      <table className="sr-only">
        <caption>Cobrado por periodo</caption>
        <tbody>
          {series.map((bucket) => (
            <tr key={bucket.key}>
              <th scope="row">{bucket.detailLabel}</th>
              <td>{money(bucket.collected)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
