import { startTransition } from "react";

// React clears a form after its server action runs, even when the action returns an error.
// Sending it ourselves keeps what was typed. The form still needs `action` for before the page is ready.
export function keepValues(formAction: (data: FormData) => void) {
  return (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => formAction(data));
  };
}
