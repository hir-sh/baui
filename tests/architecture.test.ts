import { expect, it } from "vitest";

import { checkSources } from "../tools/architecture/sources.ts";

const field = "src/components/field/Field.tsx";
const shared = "src/shared/format.ts";
const tokens = "src/tokens/index.ts";

it("allows public composition, private helpers within a component and pure lower layers", () => {
	const files = new Map([
		["src/index.ts", `export * from './components/field/index.js'`],
		[field, `import './internal.js'; import '../button/index.js'; import '../../shared/format.js'; import 'react'`],
		[shared, `import '../tokens/index.js'; export const f = (window: Size) => window.innerWidth`],
		[tokens, `import './refs.js'; export const data = { document: 'window', location: 'path' }`],
	]);
	expect(checkSources(files)).toEqual([]);
});

it.each([
	[tokens, `import type { Item } from '../shared/format.js'`, "layer"],
	[tokens, `export * from '../components/button/index.js'`, "layer"],
	[shared, `type A = import('../components/button/index.js').A`, "layer"],
	[shared, `import('agentic-ui')`, "layer"],
	[field, `export * from '../../index.js'`, "layer"],
	[field, `import '../button/../button/private.js'`, "component-api"],
	["src/index.ts", `export * from './components/button/src/index.js'`, "component-api"],
	[field, `require('../../../demo/data.js')`, "no-demo"],
	[field, `import('../../../tests/setup.ts')`, "library-only"],
	[field, `export * from '../../../tools/version.ts'`, "library-only"],
	[field, `import('@/examples/page.js')`, "no-demo"],
	[field, `import './Field.stories.js'`, "no-demo"],
	[tokens, `import type { Ref } from 'react'`, "no-react"],
	[shared, `import 'react-dom/client'`, "no-react"],
	["src/shared/view.tsx", "export const node = <br />", "no-react"],
	[shared, "export const root = document.body", "no-browser"],
	[tokens, "const lang = globalThis.navigator.language", "no-browser"],
	[tokens, "export const env = { window }", "no-browser"],
	[shared, "export type Label = React.ReactNode", "no-react"],
	[field, 'window.addEventListener("resize", callback)', "native-layout"],
	[field, 'matchMedia("(max-width: 40rem)")', "native-layout"],
	[field, "const mobile = window.innerWidth < 500", "native-layout"],
	[field, '<span role={"button"} />', "native-control"],
	[field, "<div onClick={onClick} />", "native-control"],
	[field, "<button>Speichern</button>", "ui-text"],
	[field, '<button>{loading ? "送信" : label}</button>', "ui-text"],
	[field, `<img alt={\`Photo of \${name}\`} />`, "ui-text"],
	[field, '<input placeholder="Email" />', "ui-text"],
	[field, '<input type="submit" value="Send" />', "ui-text"],
	[field, '<span>{"Items: " + count}</span>', "ui-text"],
	[shared, 'new Intl.NumberFormat("de-DE")', "ui-text"],
	[field, '<dialog aria-label={"Details"} />', "ui-text"],
	[field, '<p dir="ltr" />', "ui-text"],
	[field, '<svg fill="#ccc" />', "theme-value"],
	[field, "<span style={{ marginInline: 12 }} />", "theme-value"],
	[field, '<span style={{ color: "var(--missing)" }} />', "unknown-token"],
] as const)("reports %s:2 and a fix for %s", (file, source, rule) => {
	const errors = checkSources(new Map([[file, `// fixture\n${source}`]]));
	expect(errors).toHaveLength(1);
	expect(errors[0]).toContain(`${file}:2 [${rule}] `);
	expect(errors[0]).toMatch(/\] \w+ .+\.$/u);
});

it("accepts native controls, dynamic copy, decoration and non-layout browser features", () => {
	const code = `
		const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
		const form = (
			<form dir="auto" lang={lang}>
				<button aria-label={label} type="submit" onClick={submit}>{children}</button>
				<input placeholder={labels.example} role="switch" type="checkbox" />
				<img alt="" src="icon.png" />
				<svg stroke="currentColor" />
				<span style={{ padding: 0, color: "var(--ink)" }}>&nbsp; / {value}</span>
			</form>
		);
	`;
	expect(
		checkSources(
			new Map([
				[field, code],
				["src/tokens.css", ":root { --ink: #222 }"],
			]),
		),
	).toEqual([]);
});
