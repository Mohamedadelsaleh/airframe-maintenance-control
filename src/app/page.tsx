import Link from "next/link";
import { fleet, defectsFor } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function Fleet() {
  const [ac, defects] = await Promise.all([fleet(), defectsFor()]);
  const open = defects.filter((d) => d.status !== "closed");
  const aog = ac.filter((a) => a.status === "aog").length;
  const soonest = [...ac].sort((a, b) => a.aCheckDueDate.localeCompare(b.aCheckDueDate))[0];
  const soonestLabel = new Date(`${soonest.aCheckDueDate}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });

  const byTail = new Map<string, typeof open>();
  for (const d of open) byTail.set(d.tail, [...(byTail.get(d.tail) ?? []), d]);

  const worst = (list: typeof open | undefined) =>
    list?.some((d) => d.severity === "A")
      ? "A"
      : list?.some((d) => d.severity === "B")
        ? "B"
        : "C";

  return (
    <main className="wrap">
      <h1>Fleet airworthiness</h1>
      <p className="sub">
        {ac.length} aircraft on the certificate. Hours are airframe totals; the bar runs to the next
        A-check.
      </p>

      <div className="figures">
        <div className="figure">
          <div className="figure-label">Aircraft</div>
          <div className="figure-value">{ac.length}</div>
          <div className="figure-note">on the certificate</div>
        </div>
        <div className="figure">
          <div className="figure-label">Open defects</div>
          <div className="figure-value">{open.length}</div>
          <div className="figure-note">{defects.length - open.length} closed</div>
        </div>
        <div className="figure">
          <div className="figure-label">On ground</div>
          <div className="figure-value" style={aog ? { color: "var(--accent)" } : undefined}>
            {aog}
          </div>
          <div className="figure-note">severity A</div>
        </div>
        <div className="figure">
          <div className="figure-label">Next A-check</div>
          <div className="figure-value">{soonestLabel}</div>
          <div className="figure-note num">
            {soonest.tail} · {soonest.aCheckDueDate}
          </div>
        </div>
      </div>

      <h2>The board</h2>
      <table className="board">
        <thead>
          <tr>
            <th>Tail</th>
            <th>Type</th>
            <th>Airframe hrs</th>
            <th>Next A-check</th>
            <th>Defects</th>
            <th>State</th>
          </tr>
        </thead>
        <tbody>
          {ac.map((a) => {
            const span = Math.max(1, a.aCheckDueHours - a.hours);
            const pct = Math.min(100, Math.max(3, 100 - Math.round((span / 250) * 100)));
            const list = byTail.get(a.tail) ?? [];
            return (
              <tr key={a.tail} data-state={a.status}>
                <td>
                  <Link href={`/tail/${a.tail}`} className="tail-mark">
                    {a.tail}
                  </Link>
                </td>
                <td className="muted">{a.type}</td>
                <td className="num">{a.hours.toFixed(1)}</td>
                <td>
                  <div className="num" style={{ fontSize: 13 }}>
                    {a.aCheckDueDate}
                  </div>
                  <div className="bar" style={{ marginTop: 6 }}>
                    <i style={{ width: `${pct}%` }} />
                  </div>
                </td>
                <td>
                  {list.length ? (
                    <span className="chip" data-s={worst(list)}>
                      {list.length} open
                    </span>
                  ) : (
                    <span className="muted">none</span>
                  )}
                </td>
                <td>
                  <span className="state" data-s={a.status}>
                    {a.status}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <p style={{ marginTop: 20 }}>
        <Link className="ghost" href="/defects">
          Open the defect register
        </Link>
      </p>
    </main>
  );
}
