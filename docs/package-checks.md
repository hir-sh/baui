# Package checks

- Run `npm run build` then `node tools/pack.ts`. Success leaves one verified archive in `reports/package/`. Without a GitHub repository, the archive is private. Before the first commit, `gitHead` is all zeros.
- For an intended API or JSDoc change, rebuild and run `node tools/pack.ts --update-api`. Review [the declarations](../api/public.json) and [the catalog](../api/catalog.json) together. Edit the source to fix mistakes. Consumers can import the package subpath `./catalog.json` as JSON.
- CI compares packed types with `api/public.json` at `BASE_SHA`. It checks removed exports, value assignability and public types in both directions. Follow the [breaking change rules](../CONTRIBUTING.md#trunk-and-releases) for incompatible changes. To reproduce locally, set `BASE_SHA` and `HEAD_SHA` to full commit IDs and `PR_TITLE` for a PR.
- Check `reports/package/attw.json` for ESM and bundler resolution. The temporary React consumer compiles and runs against the archive. It checks runtime names, catalog data and shipped CSS. Add a real render example when the first component ships.
- Check `reports/package/size.json` for [limits](../tools/package/size.ts). React peers stay outside the bundle. An unused import must leave zero JavaScript bytes even without package side-effect hints.
