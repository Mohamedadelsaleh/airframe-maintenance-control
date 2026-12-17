import Link from "next/link";
import { defectsFor } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function Defects({
  searchParams,
}: {
  searchParams: Promise<{ sev?: string }>;
}) {
  const { sev } = await searchParams;
  const all = await defectsFor();
  const rows = sev ? all.filter((d) => d.severity === sev) : all;

  return (
    <main className="wrap">
      <h1>Defect register</h1>
      <p className="sub">
        Every defect raised on the certificate, newest first. Severity A grounds the aircraft.
      </p>

      <div style={{ display: "flex", gap: 8, margin: "24px 0 18px", flexWrap: "wrap" }}>
        {["", "A", "B", "C", "D"].map((s) => (
          <Link
            key={s || "all"}
            href={s ? `/defects?sev=${s}` : "/defects"}
            className="ghost num"
            data-active={sev === s || (!sev && !s) ? "" : undefined}
          >
            {s ? `SEV ${s}` : "ALL"}
          </Link>
        ))}
      </div>

      <table className="board">
        <thead>
          <tr>
            <th>Ref</th>
            <th>Tail</th>
            <th>Description</th>
            <th>Raised</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((d) => (
            <tr key={d.ref}>
              <td className="num" style={{ fontSize: 13 }}>
                {d.ref}
              </td>
              <td>
                <Link href={`/tail/${d.tail}`} className="tail-mark">
                  {d.tail}
                </Link>
              </td>
              <td>
                <span className="chip" data-s={d.severity} style={{ marginRight: 10 }}>
                  SEV {d.severity}
                </span>
                {d.title}
              </td>
              <td className="num" style={{ fontSize: 13 }}>
                {d.raisedAt}
              </td>
              <td>
                <span className="state" data-s={d.status === "open" ? "aog" : undefined}>
                  {d.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && (
        <p className="muted" style={{ marginTop: 16 }}>
          Nothing at this severity.
        </p>
      )}
    </main>
  );
}
