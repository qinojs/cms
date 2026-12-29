# Your first website

You build a small website for a pottery studio: your own layout, your own content
block, a contact form, and a setup that is ready to go live. You need a terminal, a text editor and
some HTML and CSS. The database is a file, so there is nothing else to install.

![The finished page: a header with menu, and a card with image, title, text and price](finished.png)

1. [Start the site](#1-start-the-site)
2. [Sign in and edit](#2-sign-in-and-edit)
3. [Add a page](#3-add-a-page)
4. [Build a content block](#4-build-a-content-block)
5. [Build the layout](#5-build-the-layout)
6. [Use the form](#6-use-the-form)
7. [Prepare to go live](#7-prepare-to-go-live)

## 1. Start the site

You need [Bun](https://bun.sh) 1.5 or newer, or [Node.js](https://nodejs.org) 26 or newer. Create a
folder `my-site` with two files.

`package.json`. Create it first: without it, the install lands in the next project further up.

```json
{ "private": true, "type": "module" }
```

`server.ts`:

```ts
import { App, sys } from "qinojs";

const live = process.env.NODE_ENV === "production";

const app = new App({
  dir: import.meta.resolve("./"), // database, uploads and cache go here
  dev: !live, // shows errors, and changed templates at once
});
app.stores.add(import.meta.resolve("./node_modules/qinojs/module/store.json")).add("starter.cms");
await app.init();

sys.serve({ port: 8080, hostname: "127.0.0.1" }, app.fetch);
```

Install Qino and start the server, in the folder `my-site`:

| Bun | Node.js |
|---|---|
| `bun add qinojs` | `npm install qinojs` |
| `bun --watch server.ts` | `node --watch --import qinojs/node server.ts` |

The first start builds the site and prints a password for the user `su`. Keep the terminal open.

**You see:** <http://localhost:8080> shows a page titled *Welcome*, with a menu and a contact page.

> Port in use? Change `8080` in `server.ts`. For Deno see [starter.cms](https://github.com/qinojs/qino/blob/main/module/starter.cms/README.md#on-deno).

## 2. Sign in and edit

1. Open <http://localhost:8080/login>. Sign in with the email `su` and the password from the terminal.
   It is also in `data/starter.cms/superuser.txt`: keep the password somewhere safe, then delete the file.
2. Turn on the switch at the top right, or press <kbd>E</kbd>. A short tour starts. Follow it or close it.
3. Click the title *Welcome*, type `Acme Pottery` and click somewhere else. That saves it.

**You see:** the new title, also after a reload.

While you edit, a purple bar on the right holds the panels: *Structure* (pages), *Settings* (of the
page or block), *Modules* (blocks to add), *More* and *History*. It slides away when you click into the
page. Move the mouse to the right edge to bring it back.

## 3. Add a page

1. Open *Structure* and click **root**, the top of the tree. A new page goes below the selected one.
2. Type `Workshops` into *New subpage of "root"* and press <kbd>Enter</kbd>.
3. Click **Workshops** in the tree to open the page.

![The Structure panel with the page tree and the field for a new page](structure.png)

**You see:** *Workshops* in the menu. The page is public right away. *Settings → Group access* changes that.

## 4. Build a content block

Everything in Qino is a module: a folder with a `manifest.json` (what it is) and a `plugin.ts` (what it
does). A module named `cms.cont.…` is a content block. The next part of the name is yours, here
`acme`, so blocks from different authors don't clash.

Stop the server with <kbd>Ctrl</kbd>+<kbd>C</kbd> and create the four files below, in a new folder `module`
next to `server.ts`. Then tell the server about your own modules: in `server.ts`, add one line before
`await app.init()`.

```ts
await app.stores.add(import.meta.resolve("./module/")).addAll();
```

Start the server again. New modules are found at startup.

`module/cms.cont.acme.offer/manifest.json`:

```json
{
  "name": "cms.cont.acme.offer",
  "description": "An offer with image, text and price.",
  "dependencies": ["cms", "cms.image", "cms.templateParser", "cms.text"]
}
```

`module/cms.cont.acme.offer/template.html`. It needs exactly one outer element:

```html
<article>
  <cms-image name=image width=600 height=400 />
  <h2 cms-text=title>Our offer</h2>
  <div cms-text=main>What do you get?</div>
  <p class=-price>{{settings.price|Price on request}}</p>
</article>
```

`cms-text` makes an element editable, `<cms-image>` is an image to upload, and `{{settings.price|…}}`
prints a setting, or the text after `|` while it is empty.

`module/cms.cont.acme.offer/plugin.ts`:

```ts
export const cms = {
  node: {
    css: ["pub/main.css"],
    settingsSchema: {
      properties: {
        price: { type: "string", description: "Shown below the text, for example: 45 per person" },
      },
    },
  },
};
```

`module/cms.cont.acme.offer/pub/main.css`. Qino puts `qcms-mod` on the outer element, the module name
without `cms.`:

```css
[qcms-mod="cont.acme.offer"] {
  max-width: 25rem;
  margin-block: 2rem;
  padding: 1.5rem;
  border: 1px solid;
  border-radius: .5rem;

  .-price { font-weight: bold; }
}
```

Now use it:

1. Reload the page *Workshops* and open *Modules*. Drag **Acme offer** onto the page, just below the
   title, and drop it when a yellow bar lights up.
2. Reload once, so that the page loads the CSS of the new block.
3. Click the texts and change them.
4. Point at the empty image and click the icon in its corner. A message says that there is no picture yet:
   click *OK*. Upload one (*hochladen*), save (*Speichern*) and reload. The image editor speaks only German
   for now.
5. Point at the block and click the gear on its label. Under *Settings*, enter a price.

![Dragging the block onto the page: a yellow bar marks where it will go](drag.png)

**You see:** a card with your image, text and price, at the left edge of the window. Your layout in step 5
lines it up with the title.

Try a change: `template.html` needs a reload of the page, `main.css` a restart of the server. After a change
in `plugin.ts` the server restarts by itself.

When a block needs logic, write a `render()` function instead of the template:
[Developing CMS modules](https://github.com/qinojs/qino/blob/main/module/cms/README.md). All template tags:
[cms.templateParser](https://github.com/qinojs/qino/blob/main/module/cms.templateParser/README.md).

## 5. Build the layout

A layout is a module too, named `cms.layout.…`. It draws what surrounds the content. Create four files:

`module/cms.layout.acme/manifest.json`:

```json
{
  "name": "cms.layout.acme",
  "description": "The layout of this website.",
  "dependencies": ["cms", "cms.cont.nav", "cms.templateParser", "cms.text", "u2"]
}
```

`module/cms.layout.acme/template.html`:

```html
<div id=container>
  <header id=head>
    <div class=u2-width>
      <strong cms-text=brand node=layout>Acme Pottery</strong>
      <cms-cont name=nav module=cms.cont.nav node=layout />
    </div>
  </header>
  <main id=content class=u2-width>
    <cms-cont name=main />
  </main>
  <footer id=foot>
    <div class=u2-width>
      <div cms-text=address node=layout>Acme Pottery, 1 Kiln Lane</div>
    </div>
  </footer>
</div>
```

`<cms-cont name=main />` is the content of each page. `node=layout` marks what all pages share: edit
it once and it changes everywhere.

`module/cms.layout.acme/plugin.ts` loads the base styles from [u2](https://github.com/u2ui/u2), the CSS
framework Qino uses, and renders the template:

```ts
import { renderTemplateFile } from "qinojs/cms.templateParser";
import * as u2 from "qinojs/u2";

import type { Ctx } from "qinojs";
import type { Node } from "qinojs/cms";

function render(node: Node, { ctx }: { ctx: Ctx }) {
  u2.pin(ctx, "1.6.0"); // a Qino update does not change your design
  u2.assets(ctx, [
    "css/norm/norm.css",
    "css/base/base.css",
    "css/classless/variables.css",
    "css/classless/classless.css",
    "class/width/width.css",
  ]);
  return renderTemplateFile(new URL("template.html", import.meta.url), node);
}

export const cms = { node: { css: ["pub/main.css"], render } };
```

`module/cms.layout.acme/pub/main.css`:

```css
html {
  --color: #a4502c; /* links and buttons follow this color */
  --color-bg: #fdf8f3;
  --width: 60rem;
}
#container {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
}
#head {
  padding-block: 1rem;
  background: #3b2a22;
  color: #fff;

  .u2-width { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 1rem; }
  ul { display: flex; flex-wrap: wrap; gap: 1rem; margin: 0; padding: 0; list-style: none; }
  a { color: inherit; }
  .cmsActive > a { font-weight: bold; }
}
#content { flex: 1; }
#foot { padding-block: 1.5rem; border-top: 1px solid; }
```

Restart the server. The layout is a choice of each page, so switch all pages in one go:

1. Turn editing off. Open <http://localhost:8080/en/backend/cms/modules> and click **cms.layout.standard.2**.
2. Tick the box in the table head to select all pages.
3. Choose **cms.layout.acme** under *Replace with*, click *Replace* and confirm.

![The backend page of the old layout, with all pages selected and the new layout chosen](switch-layout.png)

**You see:** every page of the site in your layout. New pages take the layout of the page above them.

## 6. Use the form

The starter already made a contact form. Add a field to it:

1. Open *Contact*, turn editing on, point at the label *Name* and click the gear on **form.fields**.
2. Under *Settings*, click *Add field* and enter the name `workshop`.
3. Turn editing off, reload, fill in the form and send it.
4. Open <http://localhost:8080/en/backend/cms/form-entries>.

![The entry in the backend](entries.png)

**You see:** your message with all fields. Every entry is kept here, even before the site can send email.
For a form on another page, drag **Form** from *Modules*, like your own block.

## 7. Prepare to go live

**Finish the content.** Signed in, the menu shows the page *First steps*. It leads you through your own
account, name and logo, the mail server, imprint and privacy policy. Delete the page when you are done.

**Set up production.** Give `App` in `server.ts` two more options:

```ts
const app = new App({
  dir: import.meta.resolve("./"), // database, uploads and cache go here
  dev: !live, // shows errors, and changed templates at once
  forceHttps: live,
  trustedProxyHops: live ? 1 : 0, // the web server in front of Qino
});
```

Qino listens on `127.0.0.1` only. In front of it goes a web server that handles HTTPS, for example
[Caddy](https://caddyserver.com) with this `Caddyfile`:

```
acme.example {
  reverse_proxy 127.0.0.1:8080
}
```

`trustedProxyHops: 1` tells Qino to believe that one proxy. Without it, `forceHttps` redirects forever.

**Copy the site.** Stop the server first, so that the database file is complete. Check that
`data/starter.cms/superuser.txt` is deleted: it holds the first password. Copy the folder without
`node_modules/`, `cache/` and `tmp/`.

The database remembers where each module lies, so tell it the new place. On the server, in the copied
folder (needs the `sqlite3` command, on Debian and Ubuntu `apt install sqlite3`):

```sh
sqlite3 qino.sqlite "UPDATE module SET url = 'file://$PWD/' || substr(url, instr(url, 'node_modules/')) WHERE url LIKE '%/node_modules/%'"
```

Without this, the start fails with *Module "cms" is installed but could not be imported*. Then install
and start:

| Bun | Node.js |
|---|---|
| `bun install --production` | `npm ci --omit=dev` |
| `NODE_ENV=production bun server.ts` | `NODE_ENV=production node --import qinojs/node server.ts` |

Let a service manager such as systemd run the last command, so that the site comes back after a reboot.

**Check it.** Open *Backend → System → Health* on the live site. It lists what is still open. Then set
up a [backup](https://github.com/qinojs/qino/blob/main/module/core/docs/module.md#files).

**You have:** a website with your own layout and your own block, ready for its domain.

## Add a second language

1. Open *Backend → Superuser → Settings → core*. Change `langs` from `en` to `en,de` and click outside the
   field. The first language is the default.
2. Add a language switch to `template.html` of your layout, below the line with `cms.cont.nav`:

   ```html
   <cms-cont name=lang module=cms.cont.lang.choose node=layout />
   ```

3. Reload the website and click **de**. The pages of the starter are already in German. How to translate
   your own: [Translate](../editing/README.md#translate).

## Where to go next

- [Look after your website](../editing/README.md): a guide to hand to the people who edit it, also in German
- [Modules](https://github.com/qinojs/qino/blob/main/module/core/docs/module.md): settings, tables and API actions of your own
- [Database access](https://github.com/qinojs/qino/blob/main/module/core/docs/db.md)
- [Who may see and edit what](https://github.com/qinojs/qino/blob/main/module/cms/ACCESS.md)
- [Let an AI assistant edit the site](https://github.com/qinojs/qino/blob/main/module/mcp/USAGE.md)
- [More starters](https://github.com/qinojs/qino/blob/main/module/starter.cms/README.md#starters): accounts, AI, shop
