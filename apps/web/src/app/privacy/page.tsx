import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What data ScorelineIQ collects, the cookies used by Google Analytics and Google AdSense, and your choices.",
  alternates: { canonical: "/privacy" },
};

const H2 = "mt-2 text-lg font-semibold text-zinc-950";

function External({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} className="underline" target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

export default function PrivacyPage() {
  return (
    <article className="flex max-w-2xl flex-col gap-4 text-sm leading-relaxed text-zinc-700">
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">Privacy policy</h1>
      <p>Last updated: 8 December 2026.</p>

      <h2 className={H2}>No accounts</h2>
      <p>
        ScorelineIQ has no user accounts, logins or profiles. You don&apos;t need to give us your name or
        email address to use the site. If you email us, we use your message and address only to reply.
      </p>

      <h2 className={H2}>Analytics</h2>
      <p>
        We use Google Analytics to understand how the site is used, such as which pages are visited and
        what kinds of devices visit them. Google Analytics sets cookies and processes data such as your IP
        address and browser details. See{" "}
        <External href="https://policies.google.com/technologies/partner-sites">
          how Google uses information from sites that use its services
        </External>
        . You can opt out with the{" "}
        <External href="https://tools.google.com/dlpage/gaoptout">Google Analytics opt-out add-on</External>.
      </p>

      <h2 className={H2}>Advertising</h2>
      <p>
        We use Google AdSense to display advertising. Third-party vendors, including Google, use cookies to
        serve ads based on your previous visits to this site or other websites. Google&apos;s advertising
        cookies enable it and its partners to serve ads to you based on those visits.
      </p>
      <p>
        You can turn off personalised advertising in{" "}
        <External href="https://adssettings.google.com">Google Ads Settings</External>, or opt out of some
        third-party vendors&apos; cookies at{" "}
        <External href="https://www.aboutads.info/choices/">aboutads.info</External>.
      </p>

      <h2 className={H2}>Cookies</h2>
      <p>
        Beyond the analytics and advertising cookies above, you can block or delete cookies in your browser
        settings. The predictions and statistics remain readable without them.
      </p>
      <p>
        If you star a match, the list of starred matches is saved in your own browser (local storage) and is
        never sent to us. Clearing your browser&apos;s site data removes it.
      </p>

      <h2 className={H2}>Server logs and security</h2>
      <p>
        Our hosting and network providers, including Cloudflare, log standard technical information such as
        IP address, browser type and pages requested, for security and reliability.
      </p>
      <p>
        We also keep our own short-lived server log of page requests (time, page, response status, browser type,
        referring site and country) to understand how the site is used and to tell real visitors from automated
        bots. Visitor IP addresses in this log are shortened to their network, so they no longer identify a single
        connection, and no cookies are stored in it. Older entries are deleted automatically, within about a month.
      </p>

      <h2 className={H2}>Links to other sites</h2>
      <p>Other websites we link to have their own privacy policies, which we don&apos;t control.</p>

      <h2 className={H2}>Changes and contact</h2>
      <p>
        We will update this page when what we collect changes. Questions or requests about your data: email{" "}
        <a href="mailto:hello@scorelineiq.com" className="underline">hello@scorelineiq.com</a>.
      </p>
    </article>
  );
}
