"use client";

import TopBar from "@/components/TopBar";
import PageHeader from "@/components/PageHeader";
import MovementForm from "@/components/MovementForm";
import MovementsTable from "@/components/MovementsTable";
import { useInventory } from "@/lib/inventory-context";

export default function IncomingOutgoingPage() {
  const { items } = useInventory();
  return (
    <>
      <TopBar />
      <main className="flex-1 overflow-y-auto p-4 sm:p-6">
        <PageHeader title="Incoming / Outgoing" description="Record stock you receive and stock that goes out." />
        <MovementForm />
        <MovementsTable items={items} />
      </main>
    </>
  );
}
