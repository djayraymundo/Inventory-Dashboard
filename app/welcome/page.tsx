import type { Metadata } from "next";
import Link from "next/link";
import { Warehouse } from "lucide-react";
import { signFont } from "../fonts/sign";
import DemoForm from "./DemoForm";
import RackDrawing from "./RackDrawing";
import StockCard from "./StockCard";
import { FEATURES } from "./features";
import "./welcome.css";

export const metadata: Metadata = {
  title: "StockPilot | Know what you have, and who changed it",
  description: "Inventory software for small businesses that keeps your counts and a record of every change.",
  // Hidden from search engines while it lives on a client's address.
  robots: { index: false, follow: false },
};

const STAFF = [
  "Look up items and add new ones",
  "Record stock in and stock out",
  "Update quantities and add notes",
  "See low stock, history and total value",
];
const ADMIN = ["Do everything staff can", "Create staff and admin accounts", "Reset passwords", "Remove accounts"];

function LogIn() {
  // No prefetch: /login is the first address here that talks to Supabase.
  return (
    <Link href="/login" prefetch={false} className="text-link">
      Log in
    </Link>
  );
}

export default function WelcomePage() {
  return (
    <div className={`welcome ${signFont.variable}`}>
      <header className="opening-bar">
        <p className="brand-mark">
          <Warehouse aria-hidden="true" />
          StockPilot
        </p>
        <div className="header-links">
          <LogIn />
          <a href="#demo" className="button button-line">
            Request a demo
          </a>
        </div>
      </header>

      <main>
        <section className="opening">
          <h1>
            <span>Know what you have,</span> <span>and who changed it.</span>
          </h1>
          <div className="opening-body">
            <div className="opening-copy">
              <p>
                StockPilot is inventory software for small businesses. It keeps your counts, and a record of every change,
                in one place.
              </p>
              <a href="#demo" className="button button-solid">
                Request a demo
              </a>
            </div>
            <RackDrawing />
          </div>
          <ol className="features">
            {FEATURES.map((feature, i) => (
              <li key={feature.title} id={`feature-${i + 1}`} data-ref={i + 1}>
                <span className="feature-number" aria-hidden="true">
                  {i + 1}
                </span>
                <div>
                  <h2>{feature.title}</h2>
                  <p>{feature.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="section story">
          <div className="section-inner">
            <h2>Every item keeps its own card.</h2>
            <p className="section-lead">
              Stock comes in, stock goes out, and the card fills in: how much, why, and who. When the balance reaches the
              minimum, the item is marked low on your dashboard.
            </p>
            <StockCard />
          </div>
        </section>

        <section className="section accounts">
          <div className="section-inner">
            <h2>
              <span>Staff run the stock.</span> <span>Admins run the accounts.</span>
            </h2>
            <div className="roles">
              <div>
                <h3>Staff</h3>
                <ul>
                  {STAFF.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3>Admin</h3>
                <ul>
                  {ADMIN.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            </div>
            <p className="both">Neither one can edit or delete an item&apos;s history.</p>
          </div>
        </section>

        <section id="demo" className="section demo">
          <div className="section-inner demo-grid">
            <div>
              <h2>Request a demo</h2>
              <p className="section-lead">Fill in the slip to ask for a walk-through of StockPilot.</p>
            </div>
            <DemoForm />
          </div>
        </section>
      </main>

      <footer className="site-foot">
        <p>StockPilot, inventory software for small businesses</p>
        <div>
          <LogIn />
          <a href="#demo" className="text-link">
            Request a demo
          </a>
        </div>
      </footer>
    </div>
  );
}
