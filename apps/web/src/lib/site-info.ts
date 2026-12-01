// Facts about who runs the site, kept in one place so the responsible-
// gambling page (and, later, About / Terms) can't drift apart.
//
// Leave a field null until it is real. Pages render the matching line
// only when the value is set, so no placeholder text is ever published.
export const SITE_INFO = {
  // Legal name of the person or company operating ScorelineIQ.
  operatorName: null as string | null,
  // Where the operator is registered, e.g. a city and country. Optional.
  operatorLocation: null as string | null,
  contactEmail: "hello@scorelineiq.com",
  // ScorelineIQ's own minimum age. The legal gambling age varies by country
  // (18 in most, higher in some), and the page says so.
  minimumAge: 18,
} as const;
