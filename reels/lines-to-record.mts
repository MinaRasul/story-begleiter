// Lists every fixed line with its file key, most important first. `npx tsx reels/lines-to-record.mts`
import { lineKey } from "./src/key";
import { LINES } from "./src/lines";
import recorded from "./src/recorded.json";
import { ALL_STORIES, storyLines } from "./src/stories";
const out: { key: string; speaker: string; text: string; story: string }[] = [];
const add = (speaker: string, text: string, story: string) => {
  const key = lineKey(speaker, text);
  if (!out.some((o) => o.key === key)) out.push({ key, speaker, text, story });
};
for (const t of Object.values(LINES)) (typeof t === "string" ? [t] : Object.values(t)).forEach((x) => add("erzaehlerin", x as string, "-"));
for (const st of ALL_STORIES) for (const [sp, t] of storyLines(st)) add(sp, t, st.id);
const todo = out.filter((o) => !(recorded as string[]).includes(o.key));
console.log(JSON.stringify(todo));
console.error("todo", todo.length, "chars", todo.reduce((n, o) => n + o.text.length, 0),
  "| companion+mond:", todo.filter((o) => o.story === "-" || o.story === "mond").reduce((n, o) => n + o.text.length, 0));
