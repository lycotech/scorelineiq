import { test } from "node:test";
import assert from "node:assert/strict";
import { venueFormSentences, type VenueTeam } from "./venue-form";
import type { TeamMatch } from "./team-pages";

const m = (isHome: boolean, scored: number, conceded: number): TeamMatch => ({ isHome, scored, conceded });
const team = (name: string, matches: TeamMatch[]): VenueTeam => ({ name, matches });

test("says nothing about a venue with too few matches", () => {
  const home = team("Alpha", [m(true, 2, 0), m(true, 1, 0), m(false, 0, 1)]); // only 2 at home
  const away = team("Beta", [m(false, 1, 1), m(false, 0, 2), m(true, 2, 2)]); // only 2 away
  const out = venueFormSentences(home, away);
  assert.ok(!out.some((s) => /at home|away from home|home match|away match/.test(s)));
});

test("an unbeaten home record and a winless away record get their own wording", () => {
  const home = team("Alpha", [m(true, 2, 0), m(true, 1, 1), m(true, 3, 1)]);
  const away = team("Beta", [m(false, 0, 1), m(false, 1, 1), m(false, 0, 2)]);
  const out = venueFormSentences(home, away);
  assert.match(out[0], /Alpha are unbeaten at home in the 3 home matches we hold \(2 wins, 1 draw\), scoring 2\.0 and conceding 0\.7 a game/);
  assert.match(out[1], /Beta have not yet won away from home in the 3 away matches we hold \(1 draw, 2 defeats\)/);
});

test("a mixed record uses the plain won/drawn/lost wording", () => {
  const home = team("Alpha", [m(true, 2, 0), m(true, 0, 1), m(true, 1, 1)]);
  const away = team("Beta", [m(false, 1, 0), m(false, 0, 2), m(false, 1, 1)]);
  const out = venueFormSentences(home, away);
  assert.match(out[0], /^At home, Alpha have won 1, drawn 1 and lost 1 of the 3 home matches we hold/);
  assert.match(out[1], /^Away from home, Beta have won 1, drawn 1 and lost 1 of the 3 away matches we hold/);
});

test("the venue comparison names the better side, or says it is close", () => {
  const strongHome = team("Alpha", [m(true, 2, 0), m(true, 3, 0), m(true, 1, 0)]); // 3.00 ppg
  const weakAway = team("Beta", [m(false, 0, 2), m(false, 0, 1), m(false, 1, 1)]); // 0.33 ppg
  assert.ok(venueFormSentences(strongHome, weakAway).some((s) => /Alpha come out ahead.*3\.00.*0\.33/.test(s)));

  const a = team("Alpha", [m(true, 1, 0), m(true, 1, 1), m(true, 0, 1)]); // 1.33
  const b = team("Beta", [m(false, 1, 0), m(false, 1, 1), m(false, 0, 1)]); // 1.33
  assert.ok(venueFormSentences(a, b).some((s) => /little between them/.test(s)));
});

test("recent goals use only the latest five matches and need three per side", () => {
  const long = [m(true, 4, 0), m(false, 2, 0), m(true, 0, 0), m(false, 1, 1), m(true, 3, 2), m(true, 9, 9), m(true, 9, 9)];
  const out = venueFormSentences(team("Alpha", long), team("Beta", long.slice(0, 3)));
  const line = out.find((s) => /latest recorded matches/.test(s)) as string;
  assert.match(line, /Alpha have scored 2\.0 and conceded 0\.6 a game \(last 5\)/);
  assert.match(line, /Beta are on 2\.0 scored and 0\.0 conceded \(last 3\)/);
  assert.ok(!venueFormSentences(team("Alpha", long), team("Beta", long.slice(0, 2))).some((s) => /latest recorded matches/.test(s)));
});

test("no history at all gives no sentences", () => {
  assert.deepEqual(venueFormSentences(team("Alpha", []), team("Beta", [])), []);
});
