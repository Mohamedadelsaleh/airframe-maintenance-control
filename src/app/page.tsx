import Link from "next/link";
import { fleet, defectsFor } from "@/lib/data";
import { Settle } from "./settle";

export const dynamic = "force-dynamic";

export default async function Fleet() {
  const [ac, defects] = await Promise.all([fleet(), defectsFor()]);
  const open = defects.filter((d) => d.status !== "closed");
  const worst = ac.filter((a) => a.status === "aog").length;

  return (
    <main className="wrap">
      <h1>Fleet airworthiness</h1>
      <p className="sub">
        {ac.length} aircraft on the certificate. {open.length} open defects, {worst} aircraft on ground.
        Hours are airframe totals; the bar is the distance to the next A-check.
      </p>

      <div className="grid2">
        <section>
          <h2>Fleet board</h2>
          <div className="ledger">
            <div className="ledger-row ledger-head">
              <span>Tail</span><span>Type</span><span>Airframe hrs</span><span>A-check due</span><span>State</span>
            </div>
            {ac.map((a, i) => {
              const span = Math.max(1, a.aCheckDueHours - a.hours);
              const pct = Math.min(100, Math.max(4, 100 - Math.round((span / 250) * 100)));
              return (
                <Settle className="ledger-row" key={a.tail} delay={i * 0.04}>
                  <Link href={`/tail/${a.tail}`} className="num" style={{ fontWeight: 600 }}>{a.tail}</Link>
                  <span style={{ fontSize: 13, color: "var(--muted)" }}>{a.type}</span>
                  <span className="num">{a.hours.toFixed(1)}</span>
                  <span>
                    <span className="num" style={{ fontSize: 12 }}>{a.aCheckDueDate}</span>
                    <span className="bar" style={{ marginTop: 6 }}><i style={{ width: `${pct}%`, background: a.status === "aog" ? "var(--bad)" : a.status === "check" ? "var(--accent)" : "var(--ok)" }} /></span>
                  </span>
                  <span className="num" style={{ fontSize: 12, color: a.status === "aog" ? "var(--bad)" : a.status === "check" ? "var(--accent)" : "var(--ok)" }}>
                    {a.status.toUpperCase()}
                  </span>
                </Settle>
              );
            })}
          </div>
        </section>

        <aside>
          <h2>Open defects</h2>
          <div className="ledger" style={{ padding: "4px 0" }}>
            {open.map((d) => (
              <div key={d.ref} style={{ padding: "10px 14px", borderTop: "1px solid var(--line)" }}>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span className="num" style={{ fontSize: 12 }}>{d.ref}</span>
                  <span className="tag" data-s={d.severity}>SEV {d.severity}</span>
                  <span className="num" style={{ fontSize: 11, color: "var(--muted)", marginLeft: "auto" }}>{d.tail}</span>
                </div>
                <div style={{ fontSize: 13, marginTop: 4 }}>{d.title}</div>
                {d.melDue && <div className="num" style={{ fontSize: 11, color: "var(--accent)", marginTop: 3 }}>MEL due {d.melDue}</div>}
              </div>
            ))}
            {open.length === 0 && <div style={{ padding: 14, fontSize: 13, color: "var(--muted)" }}>No open defects.</div>}
          </div>
          <Link href="/defects" className="ghost" style={{ display: "inline-block", marginTop: 12 }}>Open the defect register</Link>
        </aside>
      </div>
    </main>
  );
}
