import Link from "next/link";
import { signFont } from "../fonts/sign";
import RackDrawing from "../welcome/RackDrawing";
import LoginForm from "./LoginForm";
import "./login.css";

export const metadata = {
  title: "Sign in | StockPilot",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>;
}) {
  const { from } = await searchParams;
  return (
    <main className={`login ${signFont.variable}`}>
      <div className="login-scene">
        <RackDrawing tags={false} />
      </div>
      <div className="login-side">
        <div className="login-form">
          <h1>StockPilot</h1>
          <p className="login-lead">Sign in to the inventory system</p>
          <LoginForm from={from ?? "/"} />
          <div className="login-foot">
            <Link href="/welcome">About StockPilot</Link>
            <p>v1.0.0</p>
          </div>
        </div>
      </div>
    </main>
  );
}
