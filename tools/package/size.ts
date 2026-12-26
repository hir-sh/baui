import { globSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

import { build } from "esbuild";

// Fixed ceilings well above normal growth, so pull requests don't raise them. The archive ceiling
// catches unexpected files, such as sourcemaps or a copied font. The CSS and JavaScript limits
// catch bloat inside the bundles, such as an inlined image. Raise them only with the owner.
const limits = {
	archive: 512 * 1024,
	javascriptGzip: 96 * 1024,
	cssGzip: 64 * 1024,
	unusedJavaScript: 0,
};

const bundle = async (cwd: string, contents: string, ignoreAnnotations = false) => {
	const result = await build({
		stdin: { contents, resolveDir: cwd },
		absWorkingDir: cwd,
		outfile: "bundle.js",
		write: false,
		platform: "browser",
		format: "esm",
		bundle: true,
		minify: true,
		treeShaking: true,
		ignoreAnnotations,
		plugins: [
			{
				name: "peers",
				setup(builder) {
					builder.onResolve({ filter: /^(react(-dom)?|@tiptap\/[^/]+)(\/|$)/ }, ({ path }) => ({
						path,
						external: true,
						sideEffects: false,
					}));
				},
			},
		],
	});
	const js = result.outputFiles.find((file) => file.path.endsWith(".js"));
	if (!js) {
		throw new Error("Missing JavaScript bundle");
	}
	return js.contents;
};

const gzipSize = (bytes: Uint8Array) => (bytes.length === 0 ? 0 : gzipSync(bytes, { level: 9 }).length);

export const measure = async (cwd: string, name: string, archive: string) => {
	const dist = join(cwd, "node_modules", name, "dist");
	const styles = globSync("**/*.css", { cwd: dist }).sort();
	const css = Buffer.concat(styles.map((path) => readFileSync(join(dist, path))));
	const entries = `import * as ui from "${name}"; import * as editor from "${name}/editor";`;
	// A sideEffects hint can hide real top-level work. Check the code without that hint.
	const [full, unused] = await Promise.all([
		bundle(cwd, `${entries} export { ui, editor };`),
		bundle(cwd, entries, true),
	]);
	const bytes = {
		archive: statSync(archive).size,
		javascriptGzip: gzipSize(full),
		cssGzip: gzipSize(css),
		unusedJavaScript: unused.length,
	};
	return { bytes, limits };
};

export const enforceSize = (result: Awaited<ReturnType<typeof measure>>) => {
	for (const key of ["archive", "javascriptGzip", "cssGzip", "unusedJavaScript"] as const) {
		const size = result.bytes[key];
		const limit = result.limits[key];
		if (size > limit) {
			throw new Error(`${key}: ${String(size)} bytes exceeds ${String(limit)}`);
		}
	}
};
