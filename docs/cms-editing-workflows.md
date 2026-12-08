# CMS editing workflows

A practical comparison from the Qino CMS team at schwups GmbH. It covers one editorial task: change a headline and check where that change is saved and when readers can see it. Descriptions of the other CMSs are based on their documentation.

| Question | Qino CMS | Webflow CMS | Payload |
| --- | --- | --- | --- |
| Where does the editor start? | On the rendered website, with the Qino editor enabled. | In Webflow’s edit mode. Editors can update content on the visual canvas and manage structured items in the CMS. | In the Admin Panel, which generates forms from the project’s content configuration. |
| How does the editor see the change? | Change the text in place, click outside it, reload and open the version history. In the current English demo the history control may be labelled **Verlauf**. | Edit the item on the canvas or in the CMS tab. A change can be saved as a draft and published by someone with permission. | If Live Preview is configured, the front end can reflect in-progress edits next to the field form. Saving or publishing is a separate step. |
| What can the team operate itself? | The MIT-licensed CMS ships with Qino. Its starter documents Bun, Node.js and Deno. | Webflow’s ordinary code export provides static site files and a separate CSV export for CMS collections. The exported files do not run the CMS. | The TypeScript Admin Panel runs in the team’s Next.js application. |

## ApostropheCMS

ApostropheCMS is another open-source option for teams that want to edit directly on a rendered page. Its documented in-context editor autosaves to a draft. A contributor can submit that draft for review, while an editor can publish it. Consecutive autosaves by one editor can update the same draft version. The standard stack uses Node.js and MongoDB.

For the headline test, open the edited page in a signed-out browser before publishing the draft, then open it again after publishing. With Qino CMS, use the live demo to test the in-place edit and find it in the version history. If your workflow needs a separate reviewer, check which roles can edit and publish in the setup you plan to use.

## Concrete CMS

Concrete CMS also starts on the rendered page. An editor enters Edit Mode from the toolbar and opens the block containing the headline. When leaving Edit Mode, saving creates a version for editors to review. Publishing makes it visible to visitors. The page settings show the saved versions and let an authorised editor approve a version.

For the headline test, save the change before publishing and check the page both as an editor and as a signed-out visitor. Then publish the saved version and check the visitor view again.

## Try one task before choosing

Use the same headline change in each tool. Check whether the editor can tell that the change is saved, whether a reviewer can inspect it before it goes live, and what a visitor sees after a reload. Save and publish can be separate steps depending on the product, configuration and role.

In the Qino demo, sign in as an editor, make a sample page, change one text block and look for the update in the history.

- [Try Qino CMS in English](https://demo.qino.schwups.ch/en/service/try-it?utm_source=github&utm_medium=repository&utm_campaign=qino_cms_comparison)
- [Qino CMS auf Deutsch testen](https://demo.qino.schwups.ch/de/service/ausprobieren?utm_source=github&utm_medium=repository&utm_campaign=qino_cms_comparison)
- [Tell us where you looked to confirm the save](https://github.com/qinojs/cms/issues/1)

## Product documentation

- [Qino CMS starter and runtimes](https://github.com/qinojs/qino/tree/main/module/starter.cms)
- [Webflow content editing](https://help.webflow.com/hc/en-us/articles/33961251014931-Edit-site-content-as-a-content-editor) and [Webflow code export](https://help.webflow.com/hc/en-us/articles/33961386739347-How-do-I-export-my-Webflow-site-code)
- [Payload Admin Panel](https://payloadcms.com/docs/admin/overview) and [Payload Live Preview](https://payloadcms.com/docs/live-preview/overview)
- [ApostropheCMS permissions and publishing workflow](https://apostrophecms.com/docs/guide/permissions-and-workflow.html), [document versions](https://apostrophecms.com/docs/guide/document-versions.html) and [project requirements](https://github.com/apostrophecms/apostrophe)
- [Concrete CMS 9 editing and saving](https://documentation.concretecms.org/9-x/user-guide/edit-mode/general-concepts) and [page versions](https://documentation.concretecms.org/9-x/user-guide/edit-mode/settings#versions)
