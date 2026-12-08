// Marks where a display ad unit may go. No ad unit is wired in yet, so it
// renders nothing: an empty "reserved" box makes the site look unfinished.
// When real units are added, reserve their height here to avoid layout shift.
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- callers keep passing the future unit size
export function AdSlot(_props: { height?: number; label?: string }) {
  return null;
}
