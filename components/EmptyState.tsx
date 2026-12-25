import { RackSketch } from "@/app/welcome/RackDrawing";

interface EmptyStateProps {
  drawing: React.ComponentProps<typeof RackSketch>["part"];
  title: string;
  note?: string;
}

export default function EmptyState({ drawing, title, note }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center whitespace-normal px-4 py-12 text-center">
      <RackSketch part={drawing} />
      <p className="mt-4 text-sm font-medium text-ink">{title}</p>
      {note && <p className="mt-1 max-w-sm text-balance text-sm text-ink-muted">{note}</p>}
    </div>
  );
}
