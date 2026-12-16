"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Card, Input, Table, TBody, TD, TH, THead, TR, Tag } from "@/components/ui";
import type { WorkerListItem } from "@/lib/admin/workers";

export function WorkersTable({ workers }: { workers: WorkerListItem[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return workers.filter((worker) => {
      const matchesQuery =
        !q ||
        worker.fullName.toLowerCase().includes(q) ||
        (worker.email ?? "").toLowerCase().includes(q) ||
        (worker.phone ?? "").includes(q);
      const matchesStatus = status === "all" || worker.status === status;
      return matchesQuery && matchesStatus;
    });
  }, [workers, query, status]);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
        <Input
          label="Search workers"
          name="workerSearch"
          placeholder="Name, email or phone"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="statusFilter" className="text-sm font-medium text-stone-800">
            Status
          </label>
          <select
            id="statusFilter"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-11 rounded-md border border-stone-300 bg-white px-3 text-sm"
          >
            <option value="all">All</option>
            <option value="invited">Invited</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>
      </div>

      <Card className="p-0">
        {filtered.length === 0 ? (
          <p className="p-5 text-sm text-stone-500">No workers match your filters.</p>
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Worker</TH>
                <TH>Phone</TH>
                <TH>Email</TH>
                <TH>Status</TH>
              </TR>
            </THead>
            <TBody>
              {filtered.map((worker) => (
                <TR key={worker.id}>
                  <TD>
                    <Link
                      href={`/admin/workers/${worker.id}`}
                      className="flex items-center gap-3 font-medium underline"
                    >
                      {worker.photoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={worker.photoUrl}
                          alt=""
                          className="h-9 w-9 rounded-full object-cover"
                        />
                      ) : (
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-stone-200 text-xs font-semibold text-stone-700">
                          {worker.fullName.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                      {worker.fullName}
                    </Link>
                  </TD>
                  <TD>{worker.phone ?? "—"}</TD>
                  <TD>{worker.email ?? "—"}</TD>
                  <TD>
                    <Tag
                      tone={
                        worker.status === "active"
                          ? "success"
                          : worker.status === "suspended"
                            ? "danger"
                            : "warning"
                      }
                    >
                      {worker.status}
                    </Tag>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
