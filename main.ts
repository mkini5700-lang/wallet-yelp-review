import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// A Yelp review filed by the wallet itself, in three moves:
// the rating sets the tone before the complaint; the evidence is two
// specifics only this wallet would know — a $400 espresso machine
// bought at 2 a.m., and a gym membership paid for since a last visit
// in spring, both filed under "self-care"; and the voice is the
// wallet's own tired first person, the one carrying all of it. The
// dig stays warm rather than cruel: the wallet has been through a
// great deal with this customer and says so, fondly, instead of just
// calling the owner broke.
const RATING = "One star.";
const EVIDENCE =
  "He bought a $400 espresso machine at 2 a.m., still pays for a gym he last visited in spring, and calls it self-care.";
const VOICE = "I am the one carrying it.";

const BEATS = [RATING, EVIDENCE, VOICE] as const;

function compose(): string {
  return BEATS.join(" ");
}

// The entry gate allows 1-199 characters of single-line UTF-8 text.
// This entry is 152 characters.
const MIN_CHARS = 1;
const MAX_CHARS = 199;

const ENTRY = compose();

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

function count(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1;
}

// Sentence-ending periods only: a period followed by a space and a
// capital letter, or the end of the line. The "a.m." in the evidence
// beat holds two periods that end no sentence, so a raw period count
// would overcount — the original guard did exactly that and failed
// this entry, which is three sentences, not five periods.
function sentenceTerminators(line: string): number {
  return (line.match(/\.(?=\s+[A-Z]|$)/g) ?? []).length;
}

function validate(line: string): void {
  if (line.length < MIN_CHARS || line.length > MAX_CHARS) {
    fail(`entry is ${line.length} chars, gate is ${MIN_CHARS}-${MAX_CHARS}`);
  }
  if (line.includes("\n") || line.includes("\r")) {
    fail("entry must be a single line");
  }
  if (line.trim().length === 0) {
    fail("entry must not be blank");
  }
  if (line.includes("  ")) {
    fail("entry contains a double space");
  }
  // The three moves must appear once each, in rating-evidence-voice
  // order, joined by exactly one space.
  for (const beat of BEATS) {
    if (count(line, beat) !== 1) {
      fail(`entry must contain each beat exactly once: ${beat}`);
    }
  }
  const positions = BEATS.map((beat) => line.indexOf(beat));
  if (!(positions[0] < positions[1] && positions[1] < positions[2])) {
    fail("entry beats are out of order");
  }
  // Yelp format: the star rating opens the review.
  if (!line.startsWith("One star.")) {
    fail("entry must open with the star rating");
  }
  // Specifics only this wallet would know: the impulse buy (amount,
  // item, hour) and the forgotten subscription (gym, last visit spring).
  if (!line.includes("$400 espresso machine at 2 a.m.")) {
    fail("entry must name the specific impulse buy");
  }
  if (!line.includes("gym he last visited in spring")) {
    fail("entry must name the forgotten subscription");
  }
  // The wallet's own tired first-person voice.
  if (!line.includes("I am the one carrying it.")) {
    fail("entry must speak in the wallet's own voice");
  }
  // English only: no non-ASCII characters.
  if (/[^\x00-\x7F]/.test(line)) {
    fail("entry must be English ASCII text");
  }
  // Three sentences, in rating-evidence-voice order: the Yelp shape,
  // locked so no beat can drift or duplicate.
  const terminators = sentenceTerminators(line);
  if (terminators !== 3) {
    fail(`entry must be three sentences, found ${terminators} sentence ends`);
  }
  // Exactly one dollar amount: the single $400 impulse buy. A second
  // price would mean a second splurge the review never mentions.
  if (count(line, "$") !== 1) {
    fail("entry must hold exactly one dollar amount: the $400 buy");
  }
}

function main(): void {
  validate(ENTRY);
  const dir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(dir, { recursive: true });
  const target = join(dir, "entry.txt");
  writeFileSync(target, ENTRY, "utf8");
  if (readFileSync(target, "utf8") !== ENTRY) {
    fail("read-back mismatch: entry.txt does not hold the line");
  }
  console.log(`wrote ${ENTRY.length} chars to ${target}`);
}

main();
