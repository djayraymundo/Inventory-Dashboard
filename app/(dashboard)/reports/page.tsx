import TopBar from "@/components/TopBar";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";

export default function ReportsPage() {
  return (
    <>
      <TopBar />
      <main className="flex-1 overflow-y-auto p-4 sm:p-6">
        <PageHeader title="Reports" description="Stock movement and valuation reports." />
        <div className="rounded-xl border border-dashed border-line bg-surface">
          <EmptyState
            drawing="rack"
            title="Coming soon"
            note="Stock movement and valuation reports will be added in a later phase."
          />
        </div>
      </main>
    </>
  );
}
