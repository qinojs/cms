// Plays through the editing guide on a fresh site, as an editor, in a real Chrome. It fails when a
// step stops working or a label on the screen is no longer the one in the guide, and it takes the
// guide's screenshots. Run it after changes to the panel:
//   bun tests/editing.walk.mjs de [folder]     (or en; the folder keeps the CDN cache between runs)
import { mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "../../qino/node_modules/playwright-core/index.mjs";
import { App, pwHash, sys } from "@qino/qino";

const [lang = "de", folder = tmpdir() + "/qino-editing-walk"] = process.argv.slice(2);
const dir = resolve(folder); // Chrome refuses files on a path with ".."
const de = lang === "de", other = de ? "en" : "de";
const docs = new URL("../docs/editing/", import.meta.url);
const guide = readFileSync(new URL(de ? "README.de.md" : "README.md", docs), "utf8").replace(/\s+/g, " ");
const image = (name) => new URL(name + (de ? ".de" : "") + ".png", docs).pathname;

let failed = 0;
const ok = (value, what) => { console.log(value ? "  ok  " : "  FAIL", what); if (!value) failed++; };
/** The label in the site's language; the guide has to show it, in italics. */
const say = (en, german) => {
  const label = de ? german : en;
  if (!guide.includes(`*${label}*`)) ok(false, `the guide mentions "${label}"`);
  return label;
};

// --- a fresh site with an editor -------------------------------------------------------------

mkdirSync(dir, { recursive: true });
for (const entry of readdirSync(dir)) if (entry !== "cache") rmSync(`${dir}/${entry}`, { recursive: true });
const app = new App({ dir: pathToFileURL(dir + "/").href });
app.stores.add(new URL("../../qino/module/store.json", import.meta.url).href).add("starter.cms");
await app.init();
await app.settings.core.langs(`${lang},${other}`);
let pw = crypto.randomUUID();
const addUser = async (username, fields) => Number(await app.db.table("usr").insert({ username, pw: await pwHash(pw), active: true, ...fields }));
const editor = await addUser("editor@example.com", { given_name: "Rita", family_name: "Example" });
await addUser("owner@example.com", { superuser: true });
const group = Number(await app.db.one`SELECT id FROM grp WHERE name = 'admin'`);
await app.db.table("usr_grp").insert({ usr_id: editor, grp_id: group });
const stop = new AbortController();
const port = Number(process.env.PORT ?? 8391), base = `http://localhost:${port}`;
sys.serve({ port, hostname: "127.0.0.1", signal: stop.signal }, app.fetch);

const names = Object.fromEntries((await app.db.query`SELECT id, name FROM page WHERE name IS NOT NULL`).map((p) => [p.name, p.id]));
const url = (id, l = lang) => `/?cmspid=${id}&lang=${l}`;
/** What a visitor gets: status and the page without its head. */
const visitor = async (id, l = lang) => {
  const res = await fetch(base + url(id, l)), html = await res.text();
  return { status: res.status, html, main: html.match(/<main[\s\S]*<\/main>/)?.[0] ?? "" };
};

// --- the browser -----------------------------------------------------------------------------

const files = dir + "/files/";
mkdirSync(files);
const browser = await chromium.launch({ channel: "chrome" });
const person = async (user) => {
  const context = await browser.newContext({ viewport: { width: 1200, height: 740 }, locale: lang, colorScheme: "light" });
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: base });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  const wait = (ms) => page.waitForTimeout(ms);
  const open = async (path) => { await page.goto(base + path, { waitUntil: "domcontentloaded" }); await wait(2500); };
  const signIn = async () => {
    await open("/login");
    const email = page.locator("input[name=email]:visible"); // a known browser asks for the password only
    if (await email.count()) await email.first().fill(user);
    await page.locator("input[name=pw]:visible").first().fill(pw);
    await Promise.all([page.waitForNavigation({ waitUntil: "domcontentloaded" }), page.keyboard.press("Enter")]);
    await wait(2000);
  };
  return { context, page, wait, open, signIn };
};
const { page, wait, open, signIn, context } = await person("editor@example.com");
for (const [name, color] of [["old", "#c98a5e"], ["new", "#4682b4"]]) {
  await page.setContent(`<body style="margin:0;background:${color}">`);
  await page.screenshot({ path: `${files}${name}.png`, clip: { x: 0, y: 0, width: 600, height: 300 } });
}
await page.setContent("<p>Plan");
await page.pdf({ path: files + "Plan2027.pdf" });

const content = page.locator("#content");
const tree = page.locator("#tree");
const row = (title) => tree.locator(".-title").filter({ hasText: new RegExp("^\\s*" + title) }).first();
const toggleEdit = async () => { await page.mouse.move(1140, 60); await page.mouse.click(1162, 17); await wait(4000); };
const beside = async () => { await page.mouse.click(100, 500); await wait(1500); }; // next to the text: saves, closes the bar
const bar = async (label) => {
  await page.mouse.move(600, 400);
  await page.mouse.move(1178, 400, { steps: 8 }); // the right edge
  await page.locator("#panel").getByText(label, { exact: true }).locator("visible=true").last().click();
  await wait(2000);
};
const panel = async (title, open = true) => {
  const summary = page.locator("#panel-content-settings summary").filter({ hasText: title }).first();
  if (await summary.evaluate((el) => el.parentElement.open) !== open) await summary.click();
  await wait(1200);
};
const menu = async (title, label) => {
  await row(title).click({ button: "right" });
  await page.getByText(label, { exact: true }).locator("visible=true").first().click();
  await wait(1200);
};
const choose = async (button, file) => {
  const chooser = page.waitForEvent("filechooser");
  await button.click();
  await (await chooser).setFiles(files + file);
  await wait(2500);
};
const link = async (word, search) => {
  await content.locator("p", { hasText: word }).first().evaluate((p, word) => { // the double click on a word
    const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const at = walker.currentNode.data.indexOf(word);
      if (at >= 0) { p.closest("[contenteditable]").focus(); getSelection().setBaseAndExtent(walker.currentNode, at, walker.currentNode, at + word.length); return; }
    }
  }, word);
  await wait(800);
  await page.getByText("↗", { exact: true }).locator("visible=true").first().click();
  await wait(600);
  await page.keyboard.type(search);
  await wait(2000);
};

const steps = {
  async "sign in and switch on editing"() {
    await signIn();
    await toggleEdit();
    ok(await content.locator("[contenteditable]").count(), "editing is on");
    for (let i = 0; i < 4 && !await page.locator("#panel").count(); i++) await open(url(names.home)); // a CDN file that failed to load
    await wait(2000);
    await page.keyboard.press("Escape"); // the tour
    for (const label of [say("Structure", "Struktur"), say("Settings", "Einstellungen"), say("Modules", "Module"), say("More", "Mehr"), say("History", "Verlauf")])
      ok(await page.locator("#panel").getByText(label, { exact: true }).count(), "bar shows " + label);
  },
  async "change text"() {
    await open(url(names.home)); await beside();
    await content.locator("p").nth(1).click({ clickCount: 3 });
    await page.keyboard.type(de ? "Schreiben Sie uns über Kontakt." : "Write to us under Contact.");
    await page.mouse.click(100, 500);
    await page.getByText(say("The text has been saved.", "Der Text wurde gespeichert.")).first().waitFor();
    ok((await visitor(names.home)).main.includes(de ? "Schreiben Sie uns" : "Write to us"), "visitors see it at once");
  },
  async "set a link"() {
    await link(de ? "Kontakt" : "Contact", de ? "Kon" : "Con");
    await page.screenshot({ path: image("link"), clip: { x: 150, y: 80, width: 860, height: 330 } });
    await page.locator("[role=option], [role=listbox] > *").locator("visible=true").first().click();
    await wait(800); await beside();
    ok(new RegExp(`<a href="[^"]*(cmspid=${names.contact}\\b|contact|kontakt)[^"]*"`).test((await visitor(names.home)).main), "the word is a link to the page");
    const word = de ? "Schreiben" : "Write";
    await link(word, "https://example.com/"); await page.keyboard.press("Enter"); await beside();
    ok((await visitor(names.home)).main.includes('href="https://example.com/"'), "a link to another website");
    for (let i = 0; i < 2; i++) { await beside(); await content.locator("a", { hasText: word }).click(); await wait(800); } // the first time the field is empty
    const address = page.locator("input[name=href]:visible");
    await address.click(); await page.keyboard.press("Control+a"); await page.keyboard.press("Delete"); await page.keyboard.press("Enter"); await wait(600); await beside();
    ok(!(await visitor(names.home)).main.includes("example.com"), "an emptied address removes it");
  },
  async "new page"() {
    await open(url(names.home)); await bar(say("Structure", "Struktur"));
    await row("root").click(); await wait(3000);
    await page.locator("#page-add").fill("Plan"); await page.keyboard.press("Enter"); await wait(2500);
    await row("Plan").click(); await wait(3500);
    names.plan = Number(new URL(page.url()).searchParams.get("cmspid"));
    await beside();
    await content.locator("h1").click(); await page.keyboard.press("End"); await page.keyboard.press("Enter");
    await page.keyboard.type(de ? "Der Jahresplan zum Laden." : "The Jahresplan to download."); await beside();
    const { status, main } = await visitor(names.plan);
    ok(status === 200 && main.includes("Jahresplan"), "public, with its text");
    ok((await visitor(names.home)).html.includes(">Plan<"), "in the menu");
    ok(!(await visitor(names.plan, other)).main.includes("Jahresplan"), "empty in the other language, as the guide warns");
  },
  async "offer a file for download"() {
    await bar(say("Settings", "Einstellungen")); await panel(say("Files", "Dateien"));
    say("upload", "hochladen");
    await choose(page.locator("#panel .-media .-upload"), "Plan2027.pdf");
    await beside();
    await link("Jahresplan", "Plan2027");
    await page.locator("[role=option], [role=listbox] > *").locator("visible=true").first().click();
    await wait(800); await beside();
    const href = (await visitor(names.plan)).main.match(/href="([^"]*Plan2027\.pdf)"/)?.[1];
    ok(href && (await fetch(base + href)).status === 200, "visitors can download it");
  },
  async "add or replace an image"() {
    const box = await content.locator("p", { hasText: "Jahresplan" }).first().boundingBox();
    const cdp = await context.newCDPSession(page);
    for (const type of ["dragEnter", "dragOver", "drop"])
      await cdp.send("Input.dispatchDragEvent", { type, x: box.x + 500, y: box.y + 8, data: { items: [], files: [files + "old.png"], dragOperationsMask: 1 } });
    await wait(3000); await beside();
    const src = async () => (await visitor(names.plan)).main.match(/<img src="(\/dbFile[^"]*)"/)?.[1];
    const old = await src();
    ok(old, "visitors see the new image");
    const img = content.locator('img[src*="old.png"]').first();
    await img.click(); await wait(800);
    ok(await page.getByPlaceholder(say("Alt text", "Alt text")).locator("visible=true").count(), "a click offers the alt text");
    await beside();
    const editorOpen = page.getByRole("button", { name: say("Speichern", "Speichern") });
    await img.hover(); await wait(800); // the way without the double click
    await page.locator("#qgCmsContPosMenu .-opts").click(); await wait(2500);
    await panel(say("Files", "Dateien"));
    await page.locator("#panel .-media td.-edit").first().click(); await editorOpen.waitFor(); await wait(800);
    ok(true, "the pencil opens the editor"); await page.keyboard.press("Escape"); await wait(800);
    await open(url(names.plan)); await beside();
    await img.dblclick({ modifiers: ["Control"] }); await editorOpen.waitFor(); await wait(2000);
    ok(await page.getByRole("button", { name: say("zuschneiden", "zuschneiden") }).count(), "crop is offered");
    await choose(page.getByRole("button", { name: say("hochladen", "hochladen") }).last(), "new.png");
    await editorOpen.click(); await wait(3000);
    const now = await src();
    ok(now && now !== old, "visitors see the replaced image");
  },
  async "move or rename a page"() {
    await open(url(names.plan)); await bar(say("Structure", "Struktur"));
    const contact = de ? "Kontakt" : "Contact", from = await row("Plan").boundingBox(), to = await row(contact).boundingBox();
    await page.mouse.move(from.x + 20, from.y + 10); await page.mouse.down();
    await page.mouse.move(from.x + 25, from.y - 10, { steps: 6 }); await page.mouse.move(to.x + 25, to.y + 2, { steps: 12 });
    await wait(500); await page.mouse.up(); await wait(2500);
    const order = await tree.innerText();
    ok(order.indexOf("Plan") < order.indexOf(contact), "the page moved up");
    const parent = async () => Number(await app.db.one`SELECT basis FROM page WHERE id = ${names.plan}`), before = await parent();
    const drop = async (target) => {
      const from = await row("Plan").boundingBox(), to = await target.boundingBox();
      await page.mouse.move(from.x + 20, from.y + 10); await page.mouse.down();
      await page.mouse.move(from.x + 25, from.y + 20, { steps: 6 }); await page.mouse.move(to.x + 25, to.y + to.height / 2, { steps: 12 });
      await wait(500); await page.mouse.up(); await wait(2500);
    };
    await drop(row(contact)); ok(await parent() === names.contact, "dropped on a page it becomes a subpage");
    await drop(row("root")); ok(await parent() === before, "and back to the top");
    say("Settings", "Einstellungen");
    await row("Plan").click({ button: "right" }); await wait(700);
    await page.screenshot({ path: image("tree"), clip: { x: 480, y: 0, width: 705, height: 290 } });
    await page.getByText(say("Rename", "Umbenennen"), { exact: true }).locator("visible=true").first().click(); await wait(1200);
    await page.keyboard.press("Control+a"); await page.keyboard.type("Planung"); await page.keyboard.press("Enter"); await wait(2000);
    ok((await visitor(names.home)).html.includes(">Planung<"), "the menu shows the new name");
  },
  async "hide a page"() {
    await open(url(names.plan)); await bar(say("Settings", "Einstellungen")); await panel(say("Advanced", "Erweitert"));
    const box = (label) => page.locator("#panel").getByLabel(label);
    await box(say("Visible in navigation", "In der Navigation sichtbar")).uncheck(); await wait(1200);
    ok(await box(say("Searchable", "Durchsuchbar")).count(), "search has its box");
    ok(!(await visitor(names.home)).html.includes(">Planung<"), "gone from the menu");
    ok((await visitor(names.plan)).status === 200, "still open to whoever knows the address");
    await panel(say("Group access", "Gruppenzugriff"));
    const access = page.locator("#panel tr", { hasText: say("Public", "Öffentlich") }).locator("input[type=radio]");
    say("no access", "kein Zugriff"); say("view", "ansehen");
    await access.nth(0).check(); await wait(1200); ok((await visitor(names.plan)).status === 401, "locked");
    await open(url(names.plan)); await bar(say("Structure", "Struktur")); await page.screenshot({ path: dir + "/locked.png" });
    await bar(say("Settings", "Einstellungen")); await panel(say("Group access", "Gruppenzugriff"));
    await access.nth(1).check(); await wait(1200); ok((await visitor(names.plan)).status === 200, "open again");
  },
  async "undo something"() {
    await open(url(names.home)); await beside();
    const wrong = async () => { await content.locator("h1").click(); await page.keyboard.press("End"); await page.keyboard.type(" Oops"); await wait(700); };
    await wrong(); for (let i = 0; i < 6 && (await content.locator("h1").innerText()).includes("Oops"); i++) await page.keyboard.press("Control+z");
    await beside(); ok(!(await visitor(names.home)).main.includes("Oops"), "Ctrl+Z");
    await wrong(); await beside(); ok((await visitor(names.home)).main.includes("Oops"), "a mistake is saved");
    await bar(say("History", "Verlauf")); await wait(2000);
    const restore = page.getByText(say("Restore this version", "Restore this version")).locator("visible=true").first();
    await page.locator("li:has(.-date)").nth(1).click(); await wait(2500); await restore.click(); await wait(3500);
    ok(!(await visitor(names.home)).main.includes("Oops"), "the earlier version is back");
  },
  async "delete a page and bring it back"() {
    for (const [title, id, own] of [["Planung", names.plan, true], [de ? "Kontakt" : "Contact", names.contact, false]]) {
      await open(url(names.home)); await bar(say("Structure", "Struktur"));
      await menu(title, say("Delete", "Löschen")); await page.getByRole("button", { name: "OK" }).click(); await wait(2500);
      ok((await visitor(id)).status !== 200, title + " is gone");
      await open(url(names.home)); await bar(say("Structure", "Struktur"));
      const system = await row(say("System", "System")).boundingBox();
      if (!await row(say("Trash", "Papierkorb")).count()) { await page.mouse.click(system.x - 28, system.y + 11); await wait(1500); } // the triangle
      await row(say("Trash", "Papierkorb")).click(); await wait(3500); await page.mouse.click(700, 725); await wait(800);
      const card = page.locator(`.-item[data-id="${id}"]`);
      ok(await card.getByText(say("Delete permanently", "Delete permanently")).count(), "delete permanently sits next to it");
      await card.getByText(say("Restore", "Restore"), { exact: true }).click(); await wait(3000);
      ok((await visitor(id)).status === 401, "restored, but locked");
      await open(url(id)); await bar(say("Settings", "Einstellungen"));
      const access = page.locator("#panel-content-settings summary").filter({ hasText: say("Group access", "Gruppenzugriff") });
      ok(!!await access.count() === own, own ? "your own page: you can open it" : "someone else's page: you can't");
      if (!own) continue;
      await panel(say("Group access", "Gruppenzugriff"));
      await page.locator("#panel tr", { hasText: say("Public", "Öffentlich") }).locator("input[type=radio]").nth(1).check(); await wait(1200);
      ok((await visitor(id)).status === 200, "public again");
    }
  },
  async "translate"() {
    await open(url(names.plan)); await beside();
    await content.locator("p").first().click(); await page.keyboard.press("Control+a"); await page.keyboard.press("Control+c");
    await page.locator("header a").filter({ hasText: new RegExp(`^${other}$`) }).first().click(); await wait(3500); await beside();
    const frame = await content.locator('[qcms-mod="cont.text"]').first().boundingBox();
    await page.mouse.click(frame.x + 60, frame.y + 6); await page.keyboard.press("Control+v"); await wait(1500); await beside();
    ok((await visitor(names.plan, other)).main.includes("Jahresplan"), "the copied text is there, ready to translate");
  },
  async "for whoever runs the website"() {
    const owner = await person("owner@example.com");
    await owner.signIn();
    const by = async (module) => (await app.db.one`SELECT basis FROM page WHERE module = ${module}`);
    const ids = await Promise.all(["cms.backend", "cms.backend.cms", "cms.backend.cms.form", "cms.backend.users", "cms.backend.cms.tree.access"].map(by));
    await owner.open(url(ids[4]));
    for (const label of [say("Backend", "Backend"), say("CMS", "CMS"), say("Pages", "Seiten"), say("Access", "Zugriff"), say("View", "Ansehen")])
      ok(await owner.page.getByText(label).count(), "access page shows " + label);
    const line = (id) => owner.page.locator("tr", { has: owner.page.locator(`td.-cell[data-pid="${id}"]`) });
    const green = async (id) => { await line(id).locator("td[data-gid]").click(); await owner.wait(1200); };
    const expand = async (id) => { await line(id).locator(".-toggle").click(); await owner.wait(1200); };
    await green(ids[0]); await expand(ids[0]); await green(ids[1]); await green(ids[3]); await expand(ids[1]); await green(ids[2]);
    const cell = line(names.contact).locator("td.-cell").first();
    for (let i = 0; i < 3 && await cell.getAttribute("v") !== "1"; i++) { await cell.click(); await owner.wait(1200); }
    ok((await visitor(names.contact)).status === 200, "the page brought back is public again");
    await owner.context.close();
  },
  async "read form messages"() {
    const guest = await person(""), form = '[qcms-mod="cont.form"] ';
    await guest.open(url(names.contact)); await guest.wait(7000); // faster looks like spam
    for (const [name, value] of [["name", "Ada"], ["email", "ada@example.com"], ["message", "Hello there"]]) await guest.page.fill(`${form}[name=${name}]`, value);
    await guest.page.locator(form + "button").last().click(); await guest.wait(2500); await guest.context.close();
    await open(url(names.home)); await beside(); await toggleEdit();
    ok(!await content.locator("[contenteditable]").count(), "editing is off");
    await page.getByText(say("To the backend", "Zum Backend")).locator("visible=true").first().click(); await wait(2500);
    await page.locator("a").filter({ hasText: say("CMS", "CMS") }).first().click(); await wait(2000);
    await page.getByText(say("Form entries", "Formular-Einträge")).locator("visible=true").first().click(); await wait(2000);
    ok(await page.getByText("Hello there").count(), "the message is listed");
    for (const label of [say("Show spam", "Spam anzeigen"), say("To the website", "Zur Website")]) ok(await page.getByText(label).count(), "shows " + label);
  },
  async "give someone access"() {
    await page.getByText(say("Users", "Benutzer"), { exact: true }).locator("visible=true").first().click(); await wait(2000);
    ok(await page.getByText(say("Username", "Benutzername")).count(), "username is asked for");
    for (const [name, value] of [["email", "paul@example.com"], ["pw", pw], ["given_name", "Paul"], ["family_name", "Example"]]) await page.locator(`input[name=${name}]:visible`).first().fill(value);
    await page.getByRole("button", { name: say("add", "hinzufügen"), exact: true }).first().click(); await wait(2500);
    for (const label of [say("Groups", "Gruppen"), say("Active", "Aktiv")]) ok(await page.getByText(label).count(), "shows " + label);
    await page.locator("tr", { hasText: "admin" }).locator("input[type=checkbox]").last().check(); await wait(1500);
    const paul = await person("paul@example.com");
    await paul.signIn(); await paul.page.mouse.click(1162, 17); await paul.wait(4000);
    ok(await paul.page.locator("#content [contenteditable]").count(), "the new person can edit");
    await paul.context.close();
  },
  async "sign out"() {
    await open(url(names.home)); await toggleEdit(); await page.keyboard.press("Escape"); await bar(say("More", "Mehr"));
    await page.getByText(say("Change password", "Passwort ändern")).first().click(); await wait(800);
    pw = crypto.randomUUID();
    await page.fill("input[name=new]", pw); await page.fill("input[name=new2]", pw); await page.press("input[name=new2]", "Enter"); await wait(2000);
    await page.keyboard.press("Escape"); await wait(500);
    await page.getByRole("button", { name: say("log out", "abmelden") }).click(); await wait(3000);
    ok(!await page.locator(".qgCMS_editmode_switch").count(), "signed out");
    await signIn(); ok(await page.locator(".qgCMS_editmode_switch").count(), "the new password works");
    ok(await page.locator('[qcms-mod="cont.login"]').count(), "editing was on: the login page stays, as the guide says");
  },
};

for (const [name, step] of Object.entries(steps)) {
  console.log(name);
  try { await step(); }
  catch (e) {
    ok(false, e.message.split("\n").slice(0, 4).join(" ").slice(0, 400));
    await page.screenshot({ path: `${dir}/failed-${name.replaceAll(" ", "-")}.png` }).catch(() => {});
  }
}
await browser.close();
stop.abort();
console.log(failed ? `${failed} failed, see ${dir}/failed-*.png` : "The guide works.");
process.exit(failed ? 1 : 0);
