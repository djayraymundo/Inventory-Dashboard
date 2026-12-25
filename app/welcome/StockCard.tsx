"use client";

import { useEffect, useRef } from "react";

// Sample data only, written here by hand. This page never reads the inventory database.
const LINES = [
  { date: "Dec 1, 2026", in: "40", balance: "40", reason: "Item added", name: "Dana Reyes" },
  { date: "Dec 8, 2026", in: "2.5", balance: "42.5", reason: "Received", name: "Sam Ortiz" },
  { date: "Dec 15, 2026", out: "14", balance: "28.5", reason: "Used internally", name: "Lee Carter", low: true },
];

export default function StockCard() {
  const body = useRef<HTMLTableSectionElement>(null);

  // Rows still below the screen wait, then write themselves in once on entry. Without JavaScript they are simply there.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue;
          (target as HTMLElement).dataset.line = "write";
          observer.unobserve(target);
        }
      },
      { rootMargin: "0px 0px -24px" },
    );
    for (const row of Array.from(body.current!.rows)) {
      if (row.getBoundingClientRect().top < window.innerHeight) continue;
      row.dataset.line = "wait";
      observer.observe(row);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <div className="stock-card">
      <div className="card-face">
        <div className="card-head">
          <div>
            <h3>Stainless Steel Bolts (M8)</h3>
            <p className="sample">Sample data</p>
          </div>
          <dl className="card-facts">
            <div>
              <dt>Item number</dt>
              <dd className="mono">ITM-1005</dd>
            </div>
            <div>
              <dt>SKU</dt>
              <dd className="mono">RAW-BLT-088</dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd>Warehouse C</dd>
            </div>
            <div>
              <dt>Minimum</dt>
              <dd>30 kg</dd>
            </div>
          </dl>
        </div>

        {/* Roles are spelled out because the phone layout changes how the table is displayed. */}
        <table className="ledger" role="table" aria-label="Stock card for Stainless Steel Bolts, in kilograms">
          <thead role="rowgroup">
            <tr role="row">
              <th role="columnheader">Date</th>
              <th role="columnheader" className="right">In (kg)</th>
              <th role="columnheader" className="right">Out (kg)</th>
              <th role="columnheader">Balance (kg)</th>
              <th role="columnheader">Reason</th>
              <th role="columnheader">Name</th>
            </tr>
          </thead>
          <tbody ref={body} role="rowgroup">
            {LINES.map((line) => (
              <tr key={line.date} role="row">
                <td role="cell">{line.date}</td>
                <td role="cell" data-label="In" className={line.in ? "number amount" : "none"}>
                  {line.in}
                </td>
                <td role="cell" data-label="Out" className={line.out ? "number amount" : "none"}>
                  {line.out}
                </td>
                <td role="cell" data-label="Balance (kg)" className="number balance">
                  <div className="balance-inner">
                    {line.balance}
                    {line.low && (
                      <span>
                        <span className="stamp">Low</span>
                        <span className="stamp-note">Under the 30 kg minimum</span>
                      </span>
                    )}
                  </div>
                </td>
                <td role="cell">{line.reason}</td>
                <td role="cell">{line.name}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <p className="card-foot">
          <span>Value on the shelf: 28.5 kg at $6.40 per kg</span>
          <strong>$182.40</strong>
        </p>
      </div>
    </div>
  );
}
