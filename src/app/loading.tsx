export default function Loading() {
  return (
    <main className="wrap" aria-busy="true" aria-live="polite">
      <div className="sk" style={{ height: 48, width: "46%", marginTop: 34 }} />
      <div className="sk" style={{ height: 16, width: "58%", marginTop: 14 }} />
      <div className="sk" style={{ height: 104, marginTop: 28 }} />
      <div className="sk" style={{ height: 14, width: 120, marginTop: 34 }} />
      <div className="sk" style={{ height: 280, marginTop: 14 }} />
      <span style={{ position: "absolute", left: -9999 }}>Loading</span>
    </main>
  );
}
