# Qino CMS

**A modular TypeScript CMS for editing websites in place.**

[Try the live demo in English](https://demo.qino.schwups.ch/en/service/try-it?utm_source=github&utm_medium=repository&utm_campaign=qino_demo_feedback) · [Demo auf Deutsch](https://demo.qino.schwups.ch/de/service/ausprobieren?utm_source=github&utm_medium=repository&utm_campaign=qino_demo_feedback) · [Share demo feedback](https://github.com/qinojs/cms/issues/1)

Run Qino CMS on Bun, Node.js, or Deno with SQLite, MariaDB, or PostgreSQL. Editors can change content directly on the page. Developers can extend layouts, content types, permissions, and integrations.

- Inline editing and version history
- Extensible content, layout, backend, and integration modules
- Built-in authentication and WebAuthn support
- Built-in AI assistant, analytics, and MCP integration
- TypeScript, ESM, and Web-standard APIs
- Powered by the lightweight [Qino application core](https://github.com/qinojs/qino)

## About Qino CMS

[![Qino CMS editing a sample site in place, with the editor toolbar on the right](docs/images/qino-cms-live-editor.jpg)](https://demo.qino.schwups.ch/en/service/try-it?utm_source=github&utm_medium=repository&utm_campaign=qino_demo_feedback)

[Qino CMS product information](https://schwups.ch/qino) is available in German.

In the live demo, create a sample page, edit text in place and reload the page. Can you find your edit in the history? You can also check roles and permissions or try the sample checkout and course booking. Use sample data. The demo resets overnight, and its built-in AI assistant is disabled.

[Comment on GitHub](https://github.com/qinojs/cms/issues/1) or [email schwups privately](mailto:hallo@schwups.ch?subject=Qino%20CMS%20demo%20feedback). You can also leave a short note in the demo without signing in ([English](https://demo.qino.schwups.ch/en/your-idea?utm_source=github&utm_medium=repository&utm_campaign=qino_demo_feedback) · [Deutsch](https://demo.qino.schwups.ch/de/ihre-idee?utm_source=github&utm_medium=repository&utm_campaign=qino_demo_feedback)). Use sample data. Tell us which workflow you tried, where you hesitated, and what you expected to happen next.

Qino CMS is developed by [schwups GmbH](https://schwups.ch/). The CMS ships with the Qino framework as the `/cms` subpath of [`qinojs` on npm](https://www.npmjs.com/package/qinojs) and [`@qino/qino` on JSR](https://jsr.io/@qino/qino).

[Compare how five CMSs save and publish an edit](docs/cms-editing-workflows.md).

## Quick start

The published Deno starter on JSR 0.7.8 currently fails during initialization. For a local trial, use the Bun or Node.js steps below, or follow the [Deno starter issue](https://github.com/qinojs/qino/issues/351) for updates.

Use [the Qino CMS starter](https://github.com/qinojs/qino/tree/main/module/starter.cms#getting-started) to create a working site in an empty project directory. The CMS runs from the main Qino repository. The starter documents setup with Bun, [running the same setup with Node.js 26](https://github.com/qinojs/qino/tree/main/module/starter.cms#on-node), and [a Deno setup](https://github.com/qinojs/qino/tree/main/module/starter.cms#on-deno).

Once the server is running, open [http://localhost:8080/](http://localhost:8080/) for the sample site or [http://localhost:8080/login](http://localhost:8080/login) for the editor sign-in. On the first run, the starter creates a local superuser. Follow the starter guide to sign in and switch on editing.

The starter uses SQLite by default. To use an existing database server, pass its connection URL as [`App({ db })`](https://github.com/qinojs/qino#sqlite-postgresql-or-mysql). The Bun starter was verified with [MariaDB 11.8 and PostgreSQL 16](https://github.com/qinojs/qino/tree/60b2ba3d1ca3c0573c49af71ff7644fbd6e9365d/module/starter.cms): it initialized an empty database and served the starter home and sign-in pages on both.

## Source code

This repository is the entry point for Qino CMS. Its implementation lives in [`module/cms`](https://github.com/qinojs/qino/tree/main/module/cms) in the main Qino repository.

## License

[MIT](LICENSE)
