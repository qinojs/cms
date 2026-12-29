import { test } from "node:test";
import { fs } from "@qino/qino";
import { assertEquals } from "@qino/qino/tests";

const root = import.meta.dirname + "/../../qino/";
const guide = (file: string) => fs.text(import.meta.dirname + "/../docs/editing/" + file);

/** What the guide calls a label on the screen: text in italics, outside of pictures and code. */
const labels = (md: string) => new Set([...md.matchAll(/(?<!\*)\*([^*\n]+(?:\n[^*\n]+)?)\*(?!\*)/g)].map(([, label]) => label.replace(/\s+/g, " ")));

/** Not translated: fixed in the code (qino/docs/feedback), and a name that is the same everywhere. */
const FIXED = new Set(["Backend", "Alt text", "Restore this version", "Restore", "Delete permanently", "hochladen", "zuschneiden", "Speichern"]);

test("docs/editing: both languages have the same shape", async () => {
  const [en, de] = await Promise.all([guide("README.md"), guide("README.de.md")]);
  const shape = (md: string) => [...md.matchAll(/^(#+|\d+\.|\||!\[)/gm)].map(([, mark]) => mark);
  assertEquals(shape(en), shape(de));
});

test("docs/editing: the labels are the ones on the screen", async () => {
  const known = { en: new Set<string>(), de: new Set<string>() };
  for (const { name } of await fs.list(root + "module")) {
    const dir = `${root}module/${name}/`;
    const [locale, plugin] = await Promise.all(["locale/de.json", "plugin.ts"].map((file) => fs.text(dir + file).catch(() => "")));
    for (const [en, de] of Object.entries(JSON.parse(locale || "{}"))) { known.en.add(en); known.de.add(String(de)); }
    for (const [, lang, title] of plugin.matchAll(/\b(en|de): "([^"]+)"/g)) known[lang as "en" | "de"].add(title); // names of pages
  }
  for (const [lang, file] of [["en", "README.md"], ["de", "README.de.md"]] as const) {
    assertEquals([...labels(await guide(file))].filter((label) => !known[lang].has(label) && !FIXED.has(label)), [], file);
  }
});
