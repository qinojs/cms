# Qino CMS

**Qino CMS lets editors and AI agents work on the same website.**

Edit text directly on the page, or connect your own AI assistant through the Model Context Protocol (MCP). The assistant can use only the actions available to the account you connect.

[Try the live demo in English](https://demo.qino.schwups.ch/en/service/try-it?utm_source=github&utm_medium=repository&utm_campaign=qino_demo_feedback) · [Demo auf Deutsch](https://demo.qino.schwups.ch/de/service/ausprobieren?utm_source=github&utm_medium=repository&utm_campaign=qino_demo_feedback) · [Share demo feedback](https://github.com/qinojs/cms/issues/1)

Run Qino CMS on Bun, Node.js, or Deno with SQLite, MariaDB, or PostgreSQL. Editors can change content directly on the page. Developers can extend layouts, content types, permissions, and integrations.

- Inline editing and version history
- Extensible content, layout, backend, and integration modules
- Built-in authentication and WebAuthn support
- Built-in AI assistant, analytics, and MCP integration
- TypeScript, ESM, and Web-standard APIs
- Powered by the lightweight [Qino application core](https://github.com/qinojs/qino)

## Try Qino CMS with your own AI assistant

[Connect an MCP client to the public demo](https://demo.qino.schwups.ch/en/service/edit-with-ai?utm_source=github&utm_medium=repository&utm_campaign=qino_demo_feedback) using the demo editor account. Start with a read-only task.

> Show me the page tree. Where would a visitor find the next coffee course? Do not change anything.

Compare the answer with the navigation on the site. Then try creating a sample page with the assistant and editing it yourself in the browser. Use fictional data only. Other visitors can see your changes, and the demo resets nightly. The built-in AI assistant is disabled on the demo, but you can connect your own client.

## About Qino CMS

[![Qino CMS editing a sample site in place, with the editor toolbar on the right](docs/images/qino-cms-live-editor.jpg)](https://demo.qino.schwups.ch/en/service/try-it?utm_source=github&utm_medium=repository&utm_campaign=qino_demo_feedback)

[Qino CMS product information](https://schwups.ch/qino) is available in German.

In the live demo, create a sample page, edit text in place and reload the page. Can you find your edit in the history? You can also check roles and permissions or try the sample checkout and course booking.

[Comment on GitHub](https://github.com/qinojs/cms/issues/1) or [email schwups privately](mailto:hallo@schwups.ch?subject=Qino%20CMS%20demo%20feedback). You can also leave a short note in the demo without signing in ([English](https://demo.qino.schwups.ch/en/your-idea?utm_source=github&utm_medium=repository&utm_campaign=qino_demo_feedback) · [Deutsch](https://demo.qino.schwups.ch/de/ihre-idee?utm_source=github&utm_medium=repository&utm_campaign=qino_demo_feedback)). Use sample data. Tell us which workflow you tried, where you hesitated, and what you expected to happen next.

Qino CMS is developed by [schwups GmbH](https://schwups.ch/). The CMS ships with the Qino framework as the `/cms` subpath of [`qinojs` on npm](https://www.npmjs.com/package/qinojs) and [`@qino/qino` on JSR](https://jsr.io/@qino/qino).

[Compare how five CMSs save and publish an edit](docs/cms-editing-workflows.md).

## Quick start

In an empty folder, run `bun add qinojs` and create `server.ts`:

```ts
import { App, sys } from "qinojs";

const app = new App({ dir: import.meta.resolve("./") });
app.stores.add(import.meta.resolve("./node_modules/qinojs/module/store.json")).add("starter.cms");
await app.init();
sys.serve({ port: 8080, hostname: "127.0.0.1" }, app.fetch);
```

Run `bun server.ts` and open <http://localhost:8080/login>. Sign in as `su` with the password printed on first start, then turn on editing.

- **Node.js 26:** use `npm install qinojs` and the same file. Start it with `node --import qinojs/node server.ts`.
- **Deno:** follow the [JSR starter guide](https://github.com/qinojs/qino/tree/main/module/starter.cms#on-deno) with version 0.7.10 or newer. Deno may wait 24 hours before accepting a just-published version.

SQLite is the default. For another database, set [`App({ db })`](https://github.com/qinojs/qino#sqlite-postgresql-or-mysql). See the [starter guide](https://github.com/qinojs/qino/tree/main/module/starter.cms#getting-started) for more details.

Then follow [Your first website](docs/tutorial/README.md), from the empty folder to a layout and a content block of your own.

## Moving from WordPress?

Try a [two-page WordPress XML sample](docs/coffee-workshops.xml) before exporting any client data. The sample includes a parent page, a child page and two Yoast SEO fields.

1. Set up a fresh, private test site with the optional [WordPress modules](https://github.com/qinojs/qino/tree/v0.8.0/wp#usage) (`starter.wp`). The public editing demo is shared. Keep real exports off it.
2. Open **WordPress Import / Export** in the backend. Choose **Root (Home)** and **EN**, paste the [raw XML](https://raw.githubusercontent.com/qinojs/cms/main/docs/coffee-workshops.xml) into **WXR XML**, leave media downloads off and select **Run Import**.
3. In the page tree, look for **Latte art** under **Workshops**. Open the child page and check for the 90-minute class. Its SEO title should be **Latte art for beginners** and the description should read **Learn to steam milk and pour a heart.**

This checks content, hierarchy and metadata. WordPress themes and plugins do not run in Qino. Test layouts, form delivery and checkout separately.

## What does the self-hosted starter record?

In Qino 0.8.0, even a signed-out page visit can create a record in the site operator’s database. The [request handler](https://github.com/qinojs/qino/blob/v0.8.0/module/core/lib/ctx/init.ts#L24-L96) sets a first-party client ID cookie (`cid`) with a requested lifetime of five years. The access log links a client and session ID to a timestamp, IP address, browser user agent, requested URL and referrer. It can also contain submitted form data. Only selected fields are masked. Treat the log as potentially identifying.

The access log stays in the configured database. The [starter](https://github.com/qinojs/qino/blob/v0.8.0/module/starter.cms/manifest.json) also includes an [asset proxy](https://github.com/qinojs/qino/blob/v0.8.0/module/uncdn/plugin.ts#L59-L126). When an asset is missing from its cache, the server can contact the external host to fetch it.

Before deploying, use a sample form submission to check what your site stores. Decide who needs access to the records and how long to keep them.

## For editors

[Look after your website](docs/editing/README.md), also [in German](docs/editing/README.de.md): texts, pictures, pages and undoing changes.

## Developer guides

- [Your first website](docs/tutorial/README.md), step by step.
- [Start a CMS site](https://docs.qino.schwups.ch/en/docs/cms-starter/) with Bun, Node.js or Deno.
- [Build a CMS module](https://docs.qino.schwups.ch/en/docs/cms/) to control how a page renders and how editors change its content.
- [Connect an MCP client](https://docs.qino.schwups.ch/en/docs/mcp/) and check how permissions apply to the available tools.

## Source code

This repository is the entry point for Qino CMS. Its implementation lives in [`module/cms`](https://github.com/qinojs/qino/tree/main/module/cms) in the main Qino repository.

## License

[MIT](LICENSE)
