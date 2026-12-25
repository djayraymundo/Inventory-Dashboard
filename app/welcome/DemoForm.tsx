"use client";

import { useEffect, useState } from "react";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Design only: nothing here is sent or stored. See "Unfinished" in PRODUCT.md.
export default function DemoForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [closed, setClosed] = useState(false);
  // Off until the page is ready, so the browser never submits the form itself and puts the details in the address.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const value = (name: string) => String(new FormData(form).get(name) ?? "").trim();
    const next: Record<string, string> = {};
    if (!value("name")) next.name = "Enter your name.";
    if (!value("business")) next.business = "Enter your business name.";
    if (!value("email")) next.email = "Enter your email.";
    else if (!EMAIL.test(value("email"))) next.email = "Enter a full email address, like name@company.com.";
    setErrors(next);
    const first = Object.keys(next)[0];
    setClosed(!first);
    if (first) (form.elements.namedItem(first) as HTMLElement).focus();
  }

  const field = (name: string) => ({
    id: `demo-${name}`,
    name,
    required: true,
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `demo-${name}-error` : undefined,
  });
  const error = (name: string) =>
    errors[name] && (
      <p id={`demo-${name}-error`} className="cell-error">
        {errors[name]}
      </p>
    );

  return (
    <form className="slip" noValidate onSubmit={handleSubmit}>
      <div className="slip-title">
        <h3>Your details</h3>
        <p>Only the message is optional</p>
      </div>
      <div className="cell-pair">
        <div className="cell">
          <label htmlFor="demo-name">Name</label>
          <input {...field("name")} type="text" autoComplete="name" maxLength={100} />
          {error("name")}
        </div>
        <div className="cell">
          <label htmlFor="demo-business">Business name</label>
          <input {...field("business")} type="text" autoComplete="organization" maxLength={150} />
          {error("business")}
        </div>
      </div>
      <div className="cell">
        <label htmlFor="demo-email">Email</label>
        <input {...field("email")} type="email" autoComplete="email" maxLength={254} />
        {error("email")}
      </div>
      <div className="cell">
        <label htmlFor="demo-message">Message (optional)</label>
        <textarea id="demo-message" name="message" rows={3} maxLength={2000} />
      </div>
      <div className="slip-foot">
        <button type="submit" className="button button-solid" disabled={!ready}>
          Request a demo
        </button>
        <div role="status">
          {closed && (
            <p className="closed">
              <strong>Demo requests aren&apos;t open yet.</strong> Nothing was sent or saved.
            </p>
          )}
        </div>
        <noscript>
          <p className="closed">
            <strong>Demo requests aren&apos;t open yet.</strong>
          </p>
        </noscript>
      </div>
    </form>
  );
}
