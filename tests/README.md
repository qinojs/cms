The guides are checked against the CMS. The tests expect [qino](https://github.com/qinojs/qino) checked out
beside this repository, in a workspace that links `@qino/qino`:

```sh
bun test tests/
bun tests/editing.walk.mjs de   # or en: plays the guide for editors in Chrome and takes its pictures
```
