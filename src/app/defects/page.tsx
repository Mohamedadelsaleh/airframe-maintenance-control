import Link from "next/link";
import { defectsFor } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function Defects({ searchParams }: { searchParams: Promise<{ sev?: string }> }) {
  const { sev } = await searchParams;
  const all = await defectsFor();
  const rows = sev ? all.filter((d) => d.severity === sev) : all;

  return (
    <main className="wrap">
      <h1>Defect register</h1>
      <p className="sub">Every defect raised on the certificate, newest first. Severity A grounds the aircraft.</p>

      <div style={{ display: "flex", gap: 8, margin: "16px 0" }}>
        {["", "A", "B", "C", "D"].map((s) => (
          <Link key={s || "all"} href={s ? `/defects?sev=${s}` : "/defects"} className="ghost num"
            style={{ borderColor: sev === s || (!sev && !s) ? "var(--accent)" : "var(--line)" }}>
            {s ? `SEV ${s}` : "ALL"}
          </Link>
        ))}
      </div>

      <div className="ledger">
        <div className="ledger-row ledger-head" style={{ gridTemplateColumns: "0.8fr 0.8fr 2fr 0.8fr 0.8fr" }}>
          <span>Ref</span><span>Tail</span><span>Description</span><span>Raised</span><span>Status</span>
        </div>
        {rows.map((d) => (
          <div key={d.ref} className="ledger-row" style={{ gridTemplateColumns: "0.8fr 0.8fr 2fr 0.8fr 0.8fr" }}>
            <span className="num" style={{ fontSize: 12 }}>{d.ref}</span>
            <Link href={`/tail/${d.tail}`} className="num" style={{ fontSize: 12 }}>{d.tail}</Link>
            <span style={{ fontSize: 13 }}>
              <span className="tag" data-s={d.severity} style={{ marginRight: 8 }}>SEV {d.severity}</span>
              {d.title}
            </span>
            <span className="num" style={{ fontSize: 12 }}>{d.raisedAt}</span>
            <span className="num" style={{ fontSize: 12, color: d.status === "open" ? "var(--bad)" : "var(--muted)" }}>{d.status}</span>
          </div>
        ))}
        {rows.length === 0 && <div style={{ padding: 14, fontSize: 13, color: "var(--muted)" }}>Nothing at this severity.</div>}
      </div>
    </main>
  );
}
