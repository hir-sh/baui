import { expect, it } from "vitest";

import { checkSources } from "../../tools/architecture/sources.ts";

const field = "src/components/forms/Field/Field.tsx";
const shared = "src/shared/format.ts";
const tokens = "src/tokens/index.ts";

it("allows public composition, private helpers within a component and pure lower layers", () => {
	const files = new Map([
		["src/index.ts", `export { default as Field } from './components/forms/Field'`],
		[
			"src/components/forms/Field/Field.stories.tsx",
			`import {example} from '@stories/example'; import Field from './Field'; export const Playground = <Field label="Name" />`,
		],
		[
			field,
			`import './internal'; import Button, { type ButtonProps } from '@/components/actions/Button'; import '@/shared/format'; import 'react'; import './Field.css'; const Field = () => <input />; export default Field`,
		],
		[shared, `import '@/tokens'; export const f = (window: Size) => window.innerWidth`],
		[tokens, `import './refs'; export const data = { document: 'window', location: 'path' }`],
	]);
	expect(checkSources(files)).toEqual([]);
});

const hook = "src/hooks/useValue.ts";

it("lets generic hooks use React, lower layers and other hooks, and components use hooks", () => {
	const files = new Map([
		[
			hook,
			`import { type ReactNode, useState } from 'react'; import { wrap } from '@/shared/rove'; import '@/tokens'; import { useOther } from './useOther'; export const useValue = (label: ReactNode) => [useState(wrap), useOther(), React.Children.count(label)]`,
		],
		[field, `import { useValue } from '@/hooks/useValue'; const Field = () => <input />; export default Field`],
	]);
	expect(checkSources(files)).toEqual([]);
});

it.each([
	[hook, `import Button from '@/components/actions/Button'`, "layer"],
	[hook, `import type { CalendarEvent } from '@/types/calendar'`, "layer"],
	[hook, `import 'baui'`, "layer"],
	[shared, `import { useValue } from '@/hooks/useValue'`, "layer"],
	[tokens, `import { useValue } from '../hooks/useValue.js'`, "layer"],
	[hook, "export const useRoot = () => document.body", "no-browser"],
	[hook, "export const Field = () => createElement('input')", "component-file"],
	[hook, "export default function useValue() {}", "component-file"],
] as const)("keeps hooks generic: reports %s:1 for %s", (file, source, rule) => {
	const errors = checkSources(new Map([[file, source]]));
	expect(errors).toHaveLength(1);
	expect(errors[0]).toContain(`${file}:1 [${rule}] `);
});

it("reports JSX in a hook file, which is also no component path", () => {
	const view = "src/hooks/useView.tsx";
	expect(checkSources(new Map([[view, "export const useView = () => <br />"]]))).toEqual([
		expect.stringContaining(`${view}:1 [component-path] `),
		expect.stringContaining(`${view}:1 [no-jsx] `),
	]);
});

it.each([
	[field, `import Choice from '@/components/Choice'`, "component-api"],
	[field, `import Choice from '@/components/forms/Choice/'`, "import-path"],
	[field, `import Choice from '@/components/forms/Choice/index.js'`, "import-path"],
	[field, `import type { ChoiceProps } from '@/components/forms/Choice/index'`, "import-path"],
	[field, `type A = import('@/types/actions.ts').Action`, "import-path"],
	[field, `import('./internal.tsx')`, "import-path"],
	[field, `require('./internal.jsx')`, "import-path"],
	["src/index.ts", `export { default as Choice } from './components/forms/Choice/index'`, "import-path"],
	["src/components/forms/Field/Field.test.tsx", `import Field from './Field.js'`, "import-path"],
	["src/components/forms/Field/Field.spec.ts", `import { test } from '@e2e/fixture.ts'`, "import-path"],
	[tokens, `import type { Item } from '../shared/format.js'`, "layer"],
	[tokens, `export * from '../components/button/index.js'`, "layer"],
	[shared, `type A = import('../components/button/index.js').A`, "layer"],
	[shared, `import('baui')`, "layer"],
	["src/components/forms/Field/index.ts", `export type { Props } from '../../../index.js'`, "layer"],
	[field, `import '../Select/../Select/private.js'`, "component-api"],
	[field, `import '@/components/actions/Button/private.js'`, "component-api"],
	[field, `import '../../../shared/format.js'`, "source-alias"],
	[field, `import('../Select/index.js')`, "source-alias"],
	[shared, `export type { Token } from '../tokens/index.js'`, "source-alias"],
	["src/index.ts", `export * from './components/actions/Button/src/index.js'`, "component-api"],
	[field, `require('../../../../demo/data.js')`, "no-demo"],
	[field, `import('../../../../tests/setup.ts')`, "library-only"],
	[
		"src/components/forms/Field/index.ts",
		`export type { Props } from '../../../../tools/version.ts'`,
		"library-only",
	],
	[field, `import('@/examples/page.js')`, "no-demo"],
	[field, `import './Field.stories.js'`, "no-demo"],
	[field, `import '@stories/example'`, "no-demo"],
	[field, `import 'storybook/test'`, "no-demo"],
	["src/components/forms/Field/Field.stories.tsx", `import '@stories/example.ts'`, "import-path"],
	[tokens, `import type { Ref } from 'react'`, "no-react"],
	[shared, `import 'react-dom/client'`, "no-react"],
	[shared, `import { Node } from '@tiptap/react'`, "no-react"],
	["src/shared/view.tsx", "export const node = <br />", "no-react"],
	[shared, "export const root = document.body", "no-browser"],
	[tokens, "const lang = globalThis.navigator.language", "no-browser"],
	[tokens, "export const env = { window }", "no-browser"],
	[shared, "export type Label = React.ReactNode", "no-react"],
	[field, 'window.addEventListener("resize", callback)', "native-layout"],
	[field, 'matchMedia("(max-width: 40rem)")', "native-layout"],
	[field, 'window.matchMedia("(orientation: portrait)")', "native-layout"],
	[field, "new ResizeObserver(resize)", "native-layout"],
	[field, '<section role="dialog" />', "native-control"],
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
	const fixture =
		file === field ? "const Field = () => null; export default Field;" : "export { default } from './Field';";
	const errors = checkSources(new Map([[file, `${fixture}\n${source}`]]));
	expect(errors).toHaveLength(1);
	expect(errors[0]).toContain(`${file}:2 [${rule}] `);
	expect(errors[0]).toMatch(/\] \w+ .+\.$/u);
});

it("accepts native controls, dynamic copy, decoration and non-layout browser features", () => {
	const code = `
		const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
		const Field = () => (
			<form dir="auto" lang={lang}>
				<button aria-label={label} type="submit" onClick={submit}>{children}</button>
				<input placeholder={labels.example} role="switch" type="checkbox" />
				<img alt="" src="icon.png" />
				<svg stroke="currentColor" />
				<span style={{ padding: 0, color: "var(--ink)" }}>&nbsp; / {value}</span>
			</form>
		); export default Field;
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
