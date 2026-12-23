import { expect, it } from "vitest";

import { checkSources } from "../../tools/architecture/sources.ts";

const path = "src/components/forms/Field/Field.tsx";
const index = "src/components/forms/Field/index.ts";
const field = "const Field = () => <input />; export default Field;";

it("allows a default component, local helpers, type re-exports and colocated tests", () => {
	expect(
		checkSources(
			new Map([
				[path, `export { type Props } from './props'; const label = () => null; ${field}`],
				[index, `export { default, type Props } from './Field'`],
				["src/components/forms/Field/props.ts", "export interface Props { id: string }"],
				[
					"src/components/forms/Field/Field.test.tsx",
					`import Field from './Field'; render(<Field label="Name" />)`,
				],
				["src/components/forms/Field/Field.spec.ts", `import {test} from '@e2e/fixture'`],
			]),
		),
	).toEqual([]);
});

it.each([
	[path, `${field} export const Other = () => null`, "component-export"],
	[path, `${field} const Other = Field; export { Other }`, "component-export"],
	[path, `${field} export { Other } from './Other'`, "component-export"],
	[path, "export const Button = () => null", "component-export"],
	[path, "export default () => null", "component-export"],
	[path, "const Button = () => null; export default Button", "component-export"],
	[path, "export const Field = () => null", "component-export"],
	[path, `${field} export * from './other'`, "component-export"],
	[path, `import './Field.spec'; ${field}`, "library-only"],
	[path, `import '@tests/setup.ts'; ${field}`, "library-only"],
	["src/components/forms/Field/Field.spec.ts", `import '../../../../e2e/fixture.ts'`, "source-alias"],
	["src/components/forms/Field/Field.test.tsx", `import '@/components/forms/Select/Select.js'`, "component-api"],
	["src/components/forms/Field.tsx", field, "component-path"],
	["src/components/forms/Field/Button.tsx", field, "component-path"],
	["src/components/Field/Field.tsx", field, "component-path"],
	["src/components/forms/field.tsx", field, "component-path"],
	["src/components/Field.tsx", field, "component-path"],
	["src/components/forms/controls.ts", "export const Field = () => createElement('input')", "component-file"],
	[index, "export const Field = () => null", "component-index"],
	[index, "", "component-index"],
	[index, `export { default } from './Button'`, "component-index"],
	[index, `export * from './Field'`, "component-index"],
	[index, `export { Field as default } from './Field'`, "component-index"],
	[index, `export { default, Button } from './Field'`, "component-index"],
	[index, `export type { Props } from './Field'`, "component-index"],
])("rejects %s with %s", (file, source, rule) => {
	expect(checkSources(new Map([[file, source]]))).toEqual([expect.stringContaining(`[${rule}]`)]);
});
