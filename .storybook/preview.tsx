/// <reference types="vite/client" />
import "baui/styles.css";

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
		(
			Story: ComponentType,
			{ globals, name, title }: { globals: Record<string, unknown>; name: string; title: string },
		) => (
			<Theme
				dir={globals["direction"] === "rtl" ? "rtl" : "ltr"}
				mode={globals["mode"] === "dark" ? "dark" : "light"}
				style={{
					minHeight: "100dvh",
					background: tokens["--baui-canvas"],
					padding:
						name === "Shell" ||
						name.startsWith("Forma") ||
						name.startsWith("Agents") ||
						title === "Navigation/Sidebar"
							? 0
							: tokens["--baui-inset"],
				}}
			>
				<Story />
			</Theme>
		),
	],
};
