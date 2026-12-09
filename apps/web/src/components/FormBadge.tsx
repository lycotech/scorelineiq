// Last five results as W/D/L squares, oldest on the left and newest on the
// right. `form` is the provider's form string for the team; callers render
// nothing when it is missing rather than showing a placeholder.
export function FormBadge({ form }: { form: string }) {
  const results = form.split("").slice(-5);
  return (
    <span className="inline-flex gap-0.5">
      {results.map((r, i) => (
        <span
          key={i}
          className={
            "flex h-3.5 w-3.5 items-center justify-center rounded-[3px] text-[8px] font-bold text-white " +
            (r === "W" ? "bg-secondary" : r === "L" ? "bg-tertiary" : "bg-border-strong")
          }
        >
          {r}
        </span>
      ))}
    </span>
  );
}
