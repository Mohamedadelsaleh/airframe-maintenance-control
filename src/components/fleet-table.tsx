"use client";

import Link from "next/link";
import { useState } from "react";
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
import { dueLabel } from "@/lib/due";

export type FleetRow = {
  tail: string;
  type: string;
  hours: number;
  aCheckDueHours: number;
  aCheckDueDate: string;
  dueDays: number;
  status: "serviceable" | "check" | "aog";
  openDefects: number;
  worstSeverity: "A" | "B" | "C" | null;
};

function SortHeader({
  label,
  sorted,
  onToggle,
  align = "left",
}: {
  label: string;
  sorted: false | "asc" | "desc";
  onToggle: () => void;
  align?: "left" | "right";
}) {
  const Icon = sorted === "asc" ? ArrowUp : sorted === "desc" ? ArrowDown : ArrowUpDown;
  return (
    <button
      type="button"
      onClick={onToggle}
      className={cn(
        "-mx-1 inline-flex items-center gap-1 rounded px-1 py-0.5 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40 outline-none",
        align === "right" && "justify-end",
        sorted && "text-foreground",
      )}
    >
      {label}
      <Icon className="size-3 opacity-60" />
    </button>
  );
}

const columns: ColumnDef<FleetRow>[] = [
  {
    accessorKey: "tail",
    header: "Tail",
    cell: ({ row }) => (
      <Link
        href={`/tail/${row.original.tail}`}
        className="font-medium tabular-nums underline-offset-4 hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/40 rounded outline-none"
      >
        {row.original.tail}
      </Link>
    ),
  },
  {
    accessorKey: "type",
    header: "Type",
    cell: ({ row }) => <span className="text-muted-foreground">{row.original.type}</span>,
  },
  {
    accessorKey: "hours",
    header: "Airframe hrs",
    cell: ({ row }) => <span className="tabular-nums">{row.original.hours.toFixed(1)}</span>,
  },
  {
    accessorKey: "aCheckDueDate",
    header: "Next A-check",
    cell: ({ row }) => {
      const d = dueLabel(row.original.dueDays);
      return (
        <span className="flex items-center gap-2">
          <span className={cn("tabular-nums", d.overdue && "text-destructive font-medium")}>{row.original.aCheckDueDate}</span>
          {d.overdue ? (
            <Badge variant="alert" className="tabular-nums">{Math.abs(row.original.dueDays)}d overdue</Badge>
          ) : d.urgent ? (
            <span className="text-muted-foreground text-xs">{d.text}</span>
          ) : null}
        </span>
      );
    },
  },
  {
    accessorKey: "openDefects",
    header: "Defects",
    cell: ({ row }) =>
      row.original.openDefects === 0 ? (
        <span className="text-muted-foreground">none</span>
      ) : (
        <Badge variant="outline">{row.original.openDefects} open</Badge>
      ),
  },
  {
    accessorKey: "status",
    header: "State",
    cell: ({ row }) => {
      const s = row.original.status;
      return (
        <span
          className={cn(
            "text-xs font-medium uppercase tracking-wider",
            s === "aog" ? "text-destructive" : s === "check" ? "text-foreground" : "text-muted-foreground",
          )}
        >
          {s}
        </span>
      );
    },
  },
];

export function FleetTable({ data }: { data: FleetRow[] }) {
  const [sorting, setSorting] = useState<SortingState>([{ id: "aCheckDueDate", desc: false }]);

  const table = useReactTable({
    data,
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
              <TableRow
                key={row.id}
                data-state={row.original.status === "aog" ? "selected" : undefined}
                className={cn(row.original.dueDays < 0 && "[&>td:first-child]:border-l-2 [&>td:first-child]:border-l-destructive")}
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">
                No aircraft on the certificate.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
