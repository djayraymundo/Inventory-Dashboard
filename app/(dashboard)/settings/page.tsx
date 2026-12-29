import { redirect } from "next/navigation";
import TopBar from "@/components/TopBar";
import PageHeader from "@/components/PageHeader";
import { createClient } from "@/lib/supabase/server";
import ProfileCard from "./ProfileCard";
import ProfileForm from "./ProfileForm";
import SecuritySection from "./SecuritySection";

export const metadata = {
  title: "Settings | StockPilot",
};

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, is_admin, phone, address")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <>
      <TopBar />
      <main className="flex-1 overflow-y-auto p-4 sm:p-6">
        <PageHeader title="Settings" description="Manage your account and personal details." />

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
          <div className="space-y-6">
            <ProfileCard createdAt={user.created_at} />
            <SecuritySection />
          </div>
          <div className="lg:col-span-2">
            <ProfileForm
              email={user.email ?? ""}
              role={profile?.is_admin ? "Administrator" : profile?.role ?? "Staff"}
              fullName={profile?.full_name ?? ""}
              phone={profile?.phone ?? ""}
              address={profile?.address ?? ""}
            />
          </div>
        </div>
      </main>
    </>
  );
}
