"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import {
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui";
import { selectAgencyAction } from "@/lib/auth/actions";

type Agency = { name: string; slug: string; logo_path: string | null };

export function AgencyPicker({ role }: { role: "worker" | "admin" | "supervisor" }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [selected, setSelected] = useState<Agency | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/agencies?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
        });
        const data = (await res.json()) as { agencies: Agency[] };
        setAgencies(data.agencies ?? []);
      } catch {
        // Ignore aborted/stale searches.
      }
    }, 150);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  function choose() {
    if (!selected) return;

    localStorage.setItem("rota_agency_slug", selected.slug);
    localStorage.setItem("rota_agency_name", selected.name);

    const formData = new FormData();
    formData.set("agencySlug", selected.slug);
    formData.set("role", role);

    startTransition(async () => {
      await selectAgencyAction(formData);
      router.push(
        role === "worker"
          ? "/worker/login"
          : role === "supervisor"
            ? "/scan/login"
            : "/admin/login",
      );
    });
  }

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-6 py-16">
      <Card>
        <CardHeader>
          <CardTitle>Choose your agency</CardTitle>
          <CardDescription>
            Search by agency name. Your choice is remembered on this device.
          </CardDescription>
        </CardHeader>

        <div className="space-y-4">
          <Input
            label="Agency"
            name="agencySearch"
            placeholder="Start typing..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />

          <div className="max-h-80 space-y-2 overflow-y-auto" role="listbox">
            {agencies.map((agency) => {
              const isSelected = selected?.slug === agency.slug;
              return (
                <button
                  key={agency.slug}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => setSelected(agency)}
                  className={`flex w-full items-center gap-3 rounded-md border px-3 py-3 text-left text-sm transition-colors ${
                    isSelected
                      ? "border-stone-900 bg-stone-100"
                      : "border-stone-200 bg-white hover:bg-stone-50"
                  }`}
                >
                  {agency.logo_path ? (
                    // Agency logos are public assets by design; the picker only exposes active agencies.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={agency.logo_path}
                      alt=""
                      className="h-9 w-9 rounded object-cover"
                    />
                  ) : (
                    <span className="flex h-9 w-9 items-center justify-center rounded bg-stone-900 text-xs font-semibold text-white">
                      {agency.name.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                  <span className="font-medium text-stone-900">{agency.name}</span>
                </button>
              );
            })}
            {agencies.length === 0 ? (
              <p className="text-sm text-stone-500">No agencies found.</p>
            ) : null}
          </div>

          <Button onClick={choose} disabled={!selected || pending} className="w-full">
            {pending ? "Saving..." : "Continue"}
          </Button>
        </div>
      </Card>
    </main>
  );
}
