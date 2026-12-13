import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The review is built from three beats, each a named constant:
// - the rating: one star, setting the tone before the complaint;
// - the evidence: two specifics only this wallet would know — a $400
//   espresso machine bought at 2 a.m., and a gym membership paid for
//   since a last visit in spring, both filed under "self-care";
// - the voice: the wallet's own tired first person — it is the one
//   carrying all of it. The dig stays warm rather than cruel: the
//   wallet has been through a great deal with this customer and says
//   so, fondly, instead of just calling the owner broke.
const RATING_BEAT = "One star.";
const EVIDENCE_BEAT =
  "He bought a $400 espresso machine at 2 a.m., still pays for a gym he last visited in spring, and calls it self-care.";
const VOICE_BEAT = "I am the one carrying it.";

function buildLine(): string {
  return `${RATING_BEAT} ${EVIDENCE_BEAT} ${VOICE_BEAT}`;
}

// Entry gate: /output/entry.txt must be UTF-8 text of 1 to 199
// characters, not only white space. This line is 152 chars.
const MIN_CHARS = 1;
const MAX_CHARS = 199;

const LINE = buildLine();

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

function outputDir(): string {
  return process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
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
  if (!line.startsWith(`${RATING_BEAT} ${EVIDENCE_BEAT} ${VOICE_BEAT}`)) {
    fail("entry beats did not compose cleanly");
  }
  if (line.includes("  ")) {
    fail("entry contains a double space");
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
  const terminators = (line.match(/\./g) ?? []).length;
  if (terminators !== 3) {
    fail(`entry must be three sentences, found ${terminators} periods`);
  }
  const positions = [RATING_BEAT, EVIDENCE_BEAT, VOICE_BEAT].map((b) =>
    line.indexOf(b),
  );
  if (!(positions[0] < positions[1] && positions[1] < positions[2])) {
    fail("entry beats are out of order");
  }
}

function main(): void {
  validate(LINE);
  const dir = outputDir();
  mkdirSync(dir, { recursive: true });
  const target = join(dir, "entry.txt");
  writeFileSync(target, LINE, "utf8");
  const written = readFileSync(target, "utf8");
  if (written !== LINE) {
    fail("read-back mismatch: entry.txt does not hold the line");
  }
  console.log(`wrote ${LINE.length} chars to ${target}`);
}

main();
