import js from "@eslint/js";
import react from "@eslint-react/eslint-plugin";
import stylistic from "@stylistic/eslint-plugin";
import vitest from "@vitest/eslint-plugin";
import { defineConfig, globalIgnores } from "eslint/config";
import perfectionist from "eslint-plugin-perfectionist";
import playwright from "eslint-plugin-playwright";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import sonar from "eslint-plugin-sonarjs";
import sortDestructureKeys from "eslint-plugin-sort-destructure-keys";
import ts from "typescript-eslint";

import { jsxChevrons } from "./tools/architecture/chevrons.ts";

export default defineConfig(
	globalIgnores([
		"ref/",
		"coverage/",
		"dist/",
		"reports/",
		".stryker-tmp/",
		"playwright-report/",
		"test-results/",
		".husky/_/",
	]),
	js.configs.recommended,
	{
		linterOptions: { reportUnusedDisableDirectives: "error", reportUnusedInlineConfigs: "error" },
		plugins: {
			sonarjs: sonar,
			"simple-import-sort": simpleImportSort,
			"sort-destructure-keys": sortDestructureKeys,
		},
		rules: {
			"simple-import-sort/imports": "error",
			"simple-import-sort/exports": "error",
			"sort-destructure-keys/sort-destructure-keys": "error",
			eqeqeq: ["error", "always"],
			curly: ["error", "all"],
			camelcase: ["error", { ignoreDestructuring: true, ignoreGlobals: true }],
			"arrow-body-style": ["error", "as-needed"],
			"array-callback-return": "error",
			"dot-notation": "error",
			"object-shorthand": "error",
			"func-style": ["error", "expression"],
			"prefer-template": "error",
			"prefer-arrow-callback": "error",
			"no-unneeded-ternary": "error",
			"no-shadow": "error",
			"no-nested-ternary": "error",
			"no-lonely-if": "error",
			"no-else-return": "error",
			"no-template-curly-in-string": "error",
			"no-use-before-define": "error",
			complexity: ["error", 8],
			"max-depth": ["error", 3],
			"max-lines": ["error", 250],
			"max-lines-per-function": ["error", { max: 60, skipBlankLines: true }],
			"max-params": ["error", 4],
			"no-console": "error",
			"no-duplicate-imports": "error",
			"no-warning-comments": "error",
			"sonarjs/cognitive-complexity": ["error", 10],
			"sonarjs/no-duplicated-branches": "error",
			"sonarjs/no-identical-functions": "error",
			"sonarjs/no-identical-conditions": "error",
			"sonarjs/no-identical-expressions": "error",
			"sonarjs/no-nested-conditional": "error",
			"sonarjs/no-redundant-boolean": "error",
			"sonarjs/no-unused-collection": "error",
		},
	},
	{
		files: ["**/*.{ts,tsx}"],
		extends: [ts.configs.strictTypeChecked, ts.configs.stylisticTypeChecked, react.configs["strict-type-checked"]],
		languageOptions: { parserOptions: { projectService: true } },
		rules: {
			"no-shadow": "off",
			"@typescript-eslint/no-shadow": "error",
			"no-use-before-define": "off",
			"@typescript-eslint/no-use-before-define": "error",
			"@typescript-eslint/dot-notation": ["error", { allowIndexSignaturePropertyAccess: true }],
			"@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "inline-type-imports" }],
			"@typescript-eslint/no-unsafe-type-assertion": "error",
			"@typescript-eslint/strict-boolean-expressions": "error",
			"@typescript-eslint/switch-exhaustiveness-check": "error",
		},
	},
	{
		files: ["**/*.tsx"],
		plugins: { "@stylistic": stylistic, perfectionist },
		rules: {
			"@stylistic/jsx-curly-brace-presence": "error",
			"@stylistic/jsx-pascal-case": "error",
			"@stylistic/jsx-self-closing-comp": "error",
			"@stylistic/jsx-shorthand-boolean": "error",
			"perfectionist/sort-jsx-props": [
				"error",
				{
					type: "alphabetical",
					groups: ["reserved", "unknown", "shorthand-prop", "callbacks"],
					customGroups: [
						{ groupName: "reserved", elementNamePattern: "^(key|ref|children|dangerouslySetInnerHTML)$" },
						{ groupName: "callbacks", elementNamePattern: "^on[A-Z]" },
					],
				},
			],
		},
	},
	{
		files: ["src/**/*.{ts,tsx}"],
		ignores: ["src/components/*/*/*.test.tsx", "src/components/*/*/*.spec.ts"],
		plugins: { baui: { rules: { "no-drawn-chevron": jsxChevrons } } },
		rules: { "baui/no-drawn-chevron": "error" },
	},
	{
		files: ["src/**/*.{ts,tsx}"],
		ignores: ["src/components/*/*/*.test.tsx", "src/components/*/*/*.spec.ts"],
		rules: {
			"no-restricted-imports": [
				"error",
				{
					patterns: [
						"node:*",
						"**/tests/**",
						"**/e2e/**",
						"**/tools/**",
						"@tests/*",
						"@e2e/*",
						"**/*.test.*",
						"**/*.spec.*",
					],
				},
			],
			"no-restricted-syntax": [
				"error",
				{
					selector: "CallExpression[callee.property.name='addEventListener'][arguments.0.value='resize']",
					message: "Prefer container queries for layout. Document and test any required JS fallback.",
				},
			],
		},
	},
	{ files: ["**/*.test.{ts,tsx}"], extends: [vitest.configs.recommended] },
	{
		files: ["e2e/**/*.spec.ts", "src/components/*/*/*.spec.ts"],
		extends: [playwright.configs["flat/recommended"]],
		rules: {
			"no-restricted-imports": [
				"error",
				{
					paths: [
						{
							name: "@playwright/test",
							importNames: ["test", "default"],
							message: "Use e2e/fixture.ts to include axe and overflow checks.",
						},
					],
				},
			],
		},
	},
);
