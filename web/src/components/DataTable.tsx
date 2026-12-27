import {
  createColumnHelper,
  createSortedRowModel,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_text,
  tableFeatures,
  useTable,
  type ColumnDef,
  type RowData,
  type SortingState,
} from "@tanstack/react-table";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { cx } from "./ui";

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
    text: sortFn_text,
  },
});

export const columnsFor = <TRow extends RowData>() =>
  createColumnHelper<typeof features, TRow>();

const ESTIMATED_ROW_HEIGHT = 68;
const NO_SORTING: SortingState = [];
const ARIA_SORT = { asc: "ascending", desc: "descending" } as const;

export function DataTable<TRow extends { id: string }>({
  label,
  rows: data,
  columns,
  columnClasses = {},
}: {
  label: string;
  rows: readonly TRow[];
  columns: ColumnDef<typeof features, TRow, any>[];
  columnClasses?: Record<string, string>;
}) {
  const table = useTable({
    features,
    columns,
    data,
    getRowId: (row) => row.id,
    initialState: { sorting: NO_SORTING },
  });
  const body = useRef<HTMLTableSectionElement>(null);
  const [scrollMargin, setScrollMargin] = useState(0);
  useLayoutEffect(() => {
    const top = body.current?.getBoundingClientRect().top ?? 0;
    setScrollMargin(top + window.scrollY);
  }, []);

  const { rows } = table.getRowModel();
  const virtualizer = useWindowVirtualizer({
    count: rows.length,
    estimateSize: () => ESTIMATED_ROW_HEIGHT,
    getItemKey: (index) => rows[index].id,
    overscan: 8,
    scrollMargin,
  });
  const items = virtualizer.getVirtualItems();
  const before = items.length ? items[0].start - scrollMargin : 0;
  const after = items.length
    ? virtualizer.getTotalSize() - (items[items.length - 1].end - scrollMargin)
    : 0;

  return (
    <div className="overflow-hidden rounded-2xl bg-surface">
      <table
        aria-label={label}
        aria-rowcount={rows.length + 1}
        className="w-full table-fixed border-collapse text-left"
      >
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id} className="border-b border-line">
              {group.headers.map((header) => {
                const sorted = header.column.getIsSorted();
                const SortIcon = sorted === "desc" ? ArrowDown : ArrowUp;
                return (
                  <th
                    key={header.id}
                    scope="col"
                    aria-sort={sorted ? ARIA_SORT[sorted] : undefined}
                    className={cx(
                      "px-4 text-sm font-semibold text-ink-soft",
                      columnClasses[header.column.id],
                    )}
                  >
                    {header.column.getCanSort() ? (
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className="group inline-flex min-h-11 max-w-full items-center gap-1 rounded-md hover:text-ink"
                      >
                        <span className="truncate">
                          <table.FlexRender header={header} />
                        </span>
                        <SortIcon
                          size={14}
                          aria-hidden
                          className={cx(
                            "shrink-0",
                            !sorted && "opacity-0 group-hover:opacity-50",
                          )}
                        />
                      </button>
                    ) : (
                      <span className="sr-only">
                        <table.FlexRender header={header} />
                      </span>
                    )}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody ref={body}>
          {before > 0 && (
            <tr aria-hidden style={{ height: before }}>
              <td />
            </tr>
          )}
          {items.map((item) => (
            <tr
              key={item.key}
              data-index={item.index}
              aria-rowindex={item.index + 2}
              ref={virtualizer.measureElement}
              className="relative border-b border-line last:border-b-0 hover:bg-wash/50"
            >
              {rows[item.index].getAllCells().map((cell) => (
                <td
                  key={cell.id}
                  className={cx("px-4 py-3", columnClasses[cell.column.id])}
                >
                  <table.FlexRender cell={cell} />
                </td>
              ))}
            </tr>
          ))}
          {after > 0 && (
            <tr aria-hidden style={{ height: after }}>
              <td />
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
