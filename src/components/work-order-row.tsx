"use client";

import Link from "next/link";
import { useState } from "react";

import { AdvanceWorkOrder, AssignWorkOrder } from "@/components/work-order-actions";
import { ReleasePanel } from "@/components/release-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";
import type { WorkOrderState } from "@/lib/db";
import type { Role } from "@/lib/user-token";
import { STATE_LABEL } from "@/lib/work-orders";

export type RowOrder = {
  ref: string;
  tail: string;
  title: string;
  defectRef?: string | null;
  defectTitle?: string | null;
  state: WorkOrderState;
  assignedTo?: string | null;
  assignedToName?: string | null;
  createdAt: string;
  releasedBy?: string | null;
  licence?: string | null;
};

/** One work order: its row, and the release panel that belongs to it when it is awaiting inspection. */
export function WorkOrderRow({
  order,
  engineers,
  role,
  canAssign,
  columnCount,
}: {
  order: RowOrder;
  engineers: Array<{ email: string; name: string }>;
  role?: Role;
  canAssign: boolean;
  columnCount: number;
}) {
  const [open, setOpen] = useState(false);
  const canRelease = role === "certifying" && order.state === "awaiting_inspection";

  return (
    <>
      <TableRow>
        <TableCell className="text-muted-foreground tabular-nums">{order.ref}</TableCell>
        <TableCell>
          <Link
            href={`/tail/${order.tail}`}
            className="font-medium tabular-nums underline-offset-4 hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/40 rounded outline-none"
          >
            {order.tail}
          </Link>
        </TableCell>
        <TableCell className="whitespace-normal">{order.title}</TableCell>
        <TableCell className="text-muted-foreground tabular-nums">{order.defectRef ?? "—"}</TableCell>
        <TableCell className="text-muted-foreground whitespace-nowrap">
          {canAssign && order.state !== "released" ? (
            <AssignWorkOrder orderRef={order.ref} engineers={engineers} assignedTo={order.assignedTo} />
          ) : (
            order.assignedToName ?? <span className="text-xs">Unassigned</span>
          )}
        </TableCell>
        <TableCell className="text-muted-foreground text-xs tabular-nums">{order.createdAt.slice(0, 10)}</TableCell>
        <TableCell className="whitespace-normal align-top text-right">
          {order.state === "released" ? (
            <span className="text-muted-foreground text-xs">
              {order.releasedBy ? `by ${order.releasedBy}` : "released"}
              {order.licence ? ` · ${order.licence}` : ""}
            </span>
          ) : canRelease ? (
            <Button
              type="button"
              size="sm"
              variant="default"
              aria-expanded={open}
              aria-controls={`release-${order.ref}`}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? "Close" : "Release"}
            </Button>
          ) : role ? (
            <AdvanceWorkOrder orderRef={order.ref} state={order.state} role={role} />
          ) : null}
        </TableCell>
      </TableRow>
      {open && canRelease ? (
        <TableRow id={`release-${order.ref}`} className="hover:bg-transparent">
          <TableCell colSpan={columnCount} className="p-0">
            <ReleasePanel orderRef={order.ref} defectRef={order.defectRef} defectTitle={order.defectTitle} />
          </TableCell>
        </TableRow>
      ) : null}
    </>
  );
}
