"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export type DefectRow = {
  ref: string;
  tail: string;
  title: string;
  severity: "A" | "B" | "C" | "D";
  raisedAt: string;
  status: "open" | "deferred" | "closed";
  melDue?: string;
  woRef?: string;
};

function SortHeader({
  label,
  sorted,
  onToggle,
}: {
  label: string;
  sorted: false | "asc" | "desc";
  onToggle: () => void;
}) {
  const Icon = sorted === "asc" ? ArrowUp : sorted === "desc" ? ArrowDown : ArrowUpDown;
  return (
    <button
      type="button"
      onClick={onToggle}
      className={cn(
        "-mx-1 inline-flex items-center gap-1 rounded px-1 py-0.5 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40 outline-none",
        sorted && "text-foreground",
      )}
    >
      {label}
      <Icon className="size-3 opacity-60" />
    </button>
  );
}

const columns: ColumnDef<DefectRow>[] = [
  {
    accessorKey: "ref",
    header: "Ref",
    cell: ({ row }) => <span className="tabular-nums text-muted-foreground">{row.original.ref}</span>,
  },
  {
    accessorKey: "tail",
    header: "Tail",
    cell: ({ row }) => (
      <Link
        href={`/tail/${row.original.tail}`}
        className="font-medium tabular-nums underline-offset-4 hover:underline rounded focus-visible:ring-[3px] focus-visible:ring-ring/40 outline-none"
      >
        {row.original.tail}
      </Link>
    ),
  },
  {
    accessorKey: "severity",
    header: "Sev",
    cell: ({ row }) => (
      <Badge variant={row.original.severity === "A" ? "alert" : "outline"}>SEV {row.original.severity}</Badge>
    ),
  },
  {
    id: "workOrder",
    header: "Work order",
    cell: ({ row }) =>
      row.original.woRef ? (
        <Link href="/work-orders" className="tabular-nums underline-offset-4 hover:underline">
          {row.original.woRef}
        </Link>
      ) : (
        <span className="text-muted-foreground text-xs">—</span>
      ),
  },
  {
    accessorKey: "title",
    header: "Description",
    cell: ({ row }) => <span className="whitespace-normal">{row.original.title}</span>,
  },
  {
    accessorKey: "raisedAt",
    header: "Raised",
    cell: ({ row }) => <span className="tabular-nums text-muted-foreground">{row.original.raisedAt}</span>,
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <span
        className={cn(
          "text-xs font-medium uppercase tracking-wider",
          row.original.status === "open" ? "text-destructive" : "text-muted-foreground",
        )}
      >
        {row.original.status}
      </span>
    ),
  },
];

export function DefectsTable({ data, sev }: { data: DefectRow[]; sev?: string }) {
  const [sorting, setSorting] = useState<SortingState>([{ id: "raisedAt", desc: true }]);
  const rows = useMemo(() => (sev ? data.filter((d) => d.severity === sev) : data), [data, sev]);

  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div className="rounded-lg border bg-card">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((hg) => (
            <TableRow key={hg.id} className="hover:bg-transparent">
              {hg.headers.map((h) => (
                <TableHead key={h.id}>
                  {h.column.getCanSort() ? (
                    <SortHeader
                      label={String(h.column.columnDef.header)}
                      sorted={h.column.getIsSorted()}
                      onToggle={() => h.column.toggleSorting(h.column.getIsSorted() === "asc")}
                    />
                  ) : (
                    String(h.column.columnDef.header)
                  )}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.length ? (
            table.getRowModel().rows.map((row) => (
              <TableRow key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">
                Nothing at this severity.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
