import { redirect } from "next/navigation";
import TopBar from "@/components/TopBar";
import PageHeader from "@/components/PageHeader";
import { createAdminClient, getAdminUser } from "@/lib/supabase/admin";
import UsersTable, { UserRow } from "./UsersTable";

export const metadata = {
  title: "Users | StockPilot",
};

export default async function UsersPage() {
  const currentAdmin = await getAdminUser();
  if (!currentAdmin) redirect("/");

  let users: UserRow[] = [];
  let loadError: string | null = null;

  try {
    const admin = createAdminClient();
    const [{ data: authData, error: authError }, { data: profiles, error: profileError }] =
      await Promise.all([
        admin.auth.admin.listUsers({ perPage: 1000 }),
        admin.from("profiles").select("id, full_name, role, is_admin"),
      ]);
    if (authError) throw authError;
    if (profileError) throw profileError;

    const profileById = new Map(profiles.map((p) => [p.id, p]));
    users = authData.users
      .map((user) => {
        const profile = profileById.get(user.id);
        return {
          id: user.id,
          email: user.email ?? "",
          name: profile?.full_name ?? user.email ?? "",
          role: profile?.role ?? "Staff",
          isAdmin: profile?.is_admin ?? false,
          createdAt: user.created_at,
          lastSignInAt: user.last_sign_in_at ?? null,
        };
      })
      .sort((a, b) => Number(b.isAdmin) - Number(a.isAdmin) || a.name.localeCompare(b.name));
  } catch (error) {
    console.error("Failed to load users", error);
    loadError =
      error instanceof Error && error.message.includes("SUPABASE_SERVICE_ROLE_KEY")
        ? "SUPABASE_SERVICE_ROLE_KEY is missing from .env.local. Add it and restart the dev server."
        : "Couldn't load users. Please refresh the page.";
  }

  return (
    <>
      <TopBar />
      <main className="flex-1 overflow-y-auto p-4 sm:p-6">
        <PageHeader
          title="Users"
          description="Create and manage the accounts that can sign in to the system."
        />

        {loadError ? (
          <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {loadError}
          </p>
        ) : (
          <UsersTable users={users} currentUserId={currentAdmin.id} />
        )}
      </main>
    </>
  );
}
