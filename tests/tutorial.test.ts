import { test } from "node:test";
import { dirname } from "node:path";
import { App, fs } from "@qino/qino";
import { cms } from "@qino/qino/cms";
import { assert, assertEquals } from "@qino/qino/tests";

const tutorial = import.meta.dirname + "/../docs/tutorial/README.md";

/** The files a reader creates: a paragraph that starts with the path, then the code block. */
const files = async () =>
  [...(await fs.text(tutorial)).matchAll(/^`([\w./]+)`(?:(?!\n\n)[\s\S])*\n\n```\w+\n([\s\S]*?)```/gm)]
    .map(([, path, body]) => ({ path, body }));

test("docs/tutorial: block and layout work as printed", async () => {
  const dir = await fs.tempDir() + "/";
  try {
    const modules = (await files()).filter(({ path }) => path.startsWith("module/"));
    assertEquals(modules.length, 8);
    for (const { path, body } of modules) {
      await fs.mkdir(dirname(dir + path));
      // outside the workspace the package name resolves to nothing
      await fs.write(dir + path, body.replace(/"qinojs(\/[\w.]+)?"/g, (_, sub = "") => `"${import.meta.resolve("@qino/qino" + sub)}"`));
    }

    await using app = new App({ dir, db: `sqlite:${dir}site.sqlite` });
    app.stores.add(import.meta.resolve("../../qino/module/store.json")).add("starter.cms");
    await app.stores.add(`file://${dir}module/`).addAll();
    await app.init();

    const root = await cms(app).node(1);
    await root.set("module", "cms.layout.acme");
    const page = await root.child("workshops", { access: 1, visible: true });
    await page.title("en", "Workshops");
    assertEquals(page.vs.module, "cms.layout.acme", "a new page takes the layout of the page above");
    const offer = await (await page.cont("main", "cms.cont.flexible")).createCont({ module: "cms.cont.acme.offer" });
    const html = async () => (await app.fetch(new Request("http://localhost/en/workshops"))).text();

    const fresh = await html();
    for (const part of ['qcms-mod="layout.acme"', 'qcms-mod="cont.acme.offer"', "Our offer", "Price on request", "1 Kiln Lane", ">Workshops<"]) {
      assert(fresh.includes(part), part);
    }
    for (const name of ["cms.layout.acme", "cms.cont.acme.offer"]) assert(fresh.includes(`/${name}/pub/main.css`), `css of ${name}`);

    await offer.settings.price("45 per person");
    assert((await html()).includes('<p class="-price">45 per person</p>'));
  } finally {
    await fs.remove(dir, { recursive: true });
  }
});
