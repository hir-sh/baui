/// <reference types="vite/client" />
import "agentic-ui/styles.css";

import type { ComponentType } from "react";

import { Theme, tokens } from "../src";

export default {
	globalTypes: {
		mode: { toolbar: { title: "Theme", icon: "paintbrush", items: ["light", "dark"], dynamicTitle: true } },
		direction: { toolbar: { title: "Direction", items: ["ltr", "rtl"], dynamicTitle: true } },
	},
	initialGlobals: { mode: "light", direction: "ltr" },
	parameters: {
		layout: "fullscreen",
		backgrounds: { disable: true },
		controls: { expanded: true },
	},
	decorators: [
		(Story: ComponentType, { globals, name }: { globals: Record<string, unknown>; name: string }) => (
			<Theme
				dir={globals["direction"] === "rtl" ? "rtl" : "ltr"}
				mode={globals["mode"] === "dark" ? "dark" : "light"}
				style={{
					minHeight: "100dvh",
					background: tokens["--aui-canvas"],
					padding: name === "Shell" || name === "Forma" ? 0 : tokens["--aui-inset"],
				}}
			>
				<Story />
			</Theme>
		),
	],
};
