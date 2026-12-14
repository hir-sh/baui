import { resolve } from "node:path";

import { mergeConfig, type UserConfig } from "vite";

import { imports } from "../tools/styles.ts";

const stylesheet = resolve("src/styles.css");

export default {
	framework: "@storybook/react-vite",
	stories: ["../src/components/*/*/*.stories.tsx"],
	staticDirs: ["../stories/assets"],
	features: { docgenServer: false },
	typescript: { reactDocgen: false },
	viteFinal: (config: UserConfig) =>
		mergeConfig(config, {
			// Keep light-dark() inside theme tokens. Lowering it breaks nested color schemes.
			build: { cssTarget: "esnext" },
			resolve: { tsconfigPaths: true },
			server: {
				watch: { ignored: ["**/{coverage,dist,reports,.stryker-tmp,test-results,playwright-report}/**"] },
			},
			plugins: [
				{
					name: "agentic-ui-source-styles",
					// Use the package's cascade order, but let Vite watch the source files.
					resolveId: (id: string) => (id === "agentic-ui/styles.css" ? stylesheet : null),
					load: (id: string) => (id === stylesheet ? imports : null),
					enforce: "pre",
				},
			],
		}),
};
