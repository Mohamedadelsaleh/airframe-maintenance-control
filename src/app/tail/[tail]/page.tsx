import Link from "next/link";
import { notFound } from "next/navigation";
import { aircraftByTail, defectsFor, hourLogs } from "@/lib/data";
import { logHours, raiseDefect } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function Tail({ params }: { params: Promise<{ tail: string }> }) {
  const { tail } = await params;
  const ac = await aircraftByTail(tail);
  if (!ac) notFound();
  const [defects, logs] = await Promise.all([defectsFor(tail), hourLogs(tail)]);
  const toCheck = ac.aCheckDueHours - ac.hours;
  const days = Math.round((new Date(ac.aCheckDueDate).getTime() - Date.now()) / 86400000);

  return (
    <main className="wrap">
      <div style={{ display: "flex", alignItems: "baseline", gap: 12, marginTop: 26, flexWrap: "wrap" }}>
        <h1 style={{ margin: 0 }}>{ac.tail}</h1>
        <span style={{ fontSize: 13, color: "var(--muted)" }}>{ac.type}</span>
        <span className="num" style={{ fontSize: 12, color: ac.status === "aog" ? "var(--bad)" : ac.status === "check" ? "var(--accent)" : "var(--ok)" }}>
          {ac.status.toUpperCase()}
        </span>
        <Link href="/" className="ghost" style={{ marginLeft: "auto" }}>Back to fleet</Link>
      </div>

      <div className="grid2" style={{ marginTop: 18 }}>
        <section>
          <h2>Defects</h2>
          <div className="ledger">
            {defects.map((d) => (
              <div key={d.ref} style={{ padding: "11px 14px", borderTop: "1px solid var(--line)" }}>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span className="num" style={{ fontSize: 12 }}>{d.ref}</span>
                  <span className="tag" data-s={d.severity}>SEV {d.severity}</span>
                  <span className="num" style={{ fontSize: 11, color: "var(--muted)", marginLeft: "auto" }}>{d.raisedAt}</span>
                  <span className="num" style={{ fontSize: 11, color: "var(--muted)" }}>{d.status}</span>
                </div>
                <div style={{ fontSize: 13, marginTop: 4 }}>{d.title}</div>
              </div>
            ))}
            {defects.length === 0 && <div style={{ padding: 14, fontSize: 13, color: "var(--muted)" }}>No defects raised on this tail.</div>}
          </div>

          <h2>Raise a defect</h2>
          <form action={raiseDefect} className="ledger" style={{ padding: 14 }}>
            <input type="hidden" name="tail" value={ac.tail} />
            <div className="field">
              <label htmlFor="title">Description</label>
              <input id="title" name="title" required placeholder="e.g. Nose wheel shimmy on landing" />
            </div>
            <div className="field" style={{ maxWidth: 180 }}>
              <label htmlFor="severity">Severity</label>
              <select id="severity" name="severity" defaultValue="C">
                <option value="A">A — grounding</option>
                <option value="B">B — MEL, short</option>
                <option value="C">C — next check</option>
                <option value="D">D — monitor</option>
              </select>
            </div>
            <button className="primary" type="submit">Raise defect</button>
          </form>
        </section>

        <aside>
          <h2>Due</h2>
          <div className="ledger" style={{ padding: 16 }}>
            <div className="num" style={{ fontSize: 34, letterSpacing: "-0.03em" }}>{toCheck.toFixed(1)}</div>
            <div style={{ fontSize: 12, color: "var(--muted)" }}>hours to A-check · {days} days</div>
            <div style={{ marginTop: 14, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div>
                <div className="num" style={{ fontSize: 18 }}>{ac.hours.toFixed(1)}</div>
                <div style={{ fontSize: 11, color: "var(--muted)" }}>airframe hours</div>
              </div>
              <div>
                <div className="num" style={{ fontSize: 18 }}>{ac.cycles}</div>
                <div style={{ fontSize: 11, color: "var(--muted)" }}>cycles</div>
              </div>
            </div>
          </div>

          <h2>Log hours</h2>
          <form action={logHours} className="ledger" style={{ padding: 14 }}>
            <input type="hidden" name="tail" value={ac.tail} />
            <div className="field">
              <label htmlFor="hours">Hours flown</label>
              <input id="hours" name="hours" type="number" step="0.1" min="0.1" required placeholder="1.4" className="num" />
            </div>
            <div className="field">
              <label htmlFor="cycles">Cycles</label>
              <input id="cycles" name="cycles" type="number" step="1" min="0" required placeholder="2" className="num" />
            </div>
            <div className="field">
              <label htmlFor="by">Logged by</label>
              <input id="by" name="by" defaultValue="line" />
            </div>
            <button className="primary" type="submit">Add to tech log</button>
          </form>

          <h2>Tech log</h2>
          <div className="ledger">
            {logs.map((l, i) => (
              <div key={i} className="ledger-row" style={{ gridTemplateColumns: "1fr 1fr 1fr", fontSize: 12 }}>
                <span className="num">{l.hours.toFixed(1)}</span>
                <span className="num">{l.cycles}</span>
                <span className="num" style={{ color: "var(--muted)" }}>{l.at.slice(0, 16).replace("T", " ")}</span>
              </div>
            ))}
            {logs.length === 0 && <div style={{ padding: 14, fontSize: 13, color: "var(--muted)" }}>Nothing logged yet.</div>}
          </div>
        </aside>
      </div>
    </main>
  );
}
