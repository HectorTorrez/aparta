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
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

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
    <div className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/8">
      <Table
        aria-label={label}
        aria-rowcount={rows.length + 1}
        className="table-fixed"
      >
        <TableHeader>
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id} className="hover:bg-transparent">
              {group.headers.map((header) => {
                const sorted = header.column.getIsSorted();
                const SortIcon = sorted === "desc" ? ArrowDown : ArrowUp;
                return (
                  <TableHead
                    key={header.id}
                    scope="col"
                    aria-sort={sorted ? ARIA_SORT[sorted] : undefined}
                    className={columnClasses[header.column.id]}
                  >
                    {header.column.getCanSort() ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={header.column.getToggleSortingHandler()}
                        className="group -mx-3 max-w-[calc(100%+1.5rem)] in-[.text-right]:flex-row-reverse"
                      >
                        <span className="truncate">
                          <table.FlexRender header={header} />
                        </span>
                        <SortIcon
                          size={14}
                          aria-hidden
                          className={cn(
                            "shrink-0",
                            !sorted && "opacity-0 group-hover:opacity-50",
                          )}
                        />
                      </Button>
                    ) : (
                      <span className="sr-only">
                        <table.FlexRender header={header} />
                      </span>
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody ref={body}>
          {before > 0 && (
            <TableRow aria-hidden style={{ height: before }}>
              <TableCell className="p-0" />
            </TableRow>
          )}
          {items.map((item) => (
            <TableRow
              key={item.key}
              data-index={item.index}
              aria-rowindex={item.index + 2}
              ref={virtualizer.measureElement}
              className="relative"
            >
              {rows[item.index].getAllCells().map((cell) => (
                <TableCell
                  key={cell.id}
                  className={columnClasses[cell.column.id]}
                >
                  <table.FlexRender cell={cell} />
                </TableCell>
              ))}
            </TableRow>
          ))}
          {after > 0 && (
            <TableRow aria-hidden style={{ height: after }}>
              <TableCell className="p-0" />
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
