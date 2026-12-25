import { example, translated } from "@stories/example";

import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";
import Avatar from "@/components/media/Avatar";

import AvatarGroup from "./AvatarGroup";

export default { title: "Media/AvatarGroup", component: AvatarGroup };

const faces = (
	<>
		<Avatar alt="" name="Maya Bennett" src="./forma/maya.webp" />
		<Avatar alt="" name="Sam Okafor" />
		<Avatar alt="" name="Elena Hart" src="./forma/profile.webp" />
	</>
);

export const Playground = example(
	"AvatarGroup",
	{ "aria-label": "Maya, Sam, Elena and 3 more people", children: faces, count: 3, size: "lg" },
	(props) => <AvatarGroup {...props} />,
);

export const Translated = translated(Playground, {
	"aria-label": "مايا وسام وإيلينا و٣ آخرون",
	count: "٣",
	children: (
		<>
			<Avatar alt="" name="Maya Bennett" src="./forma/maya.webp" />
			<Avatar alt="" lang="ar" name="سام أوكافور" />
			<Avatar alt="" name="Elena Hart" src="./forma/profile.webp" />
		</>
	),
});

const team = ["Elena Hart", "Sam Okafor", "Ines Moreau", "Jonas Berg"];

/** Without a name for the group, each face has its own. */
export const Named = {
	render: () => (
		<AvatarGroup count={8} countLabel="8 more people">
			{team.map((name) => (
				<Avatar key={name} alt={name} />
			))}
		</AvatarGroup>
	),
};

/** The gap between the faces shows what lies below: the page, a panel, a tint or the accent. */
export const Surfaces = {
	render: () => (
		<Stack>
			{(["sm", "md", "lg", "xl"] as const).map((size) => (
				<AvatarGroup key={size} aria-label="The team" count={size === "xl" ? 128 : 12} size={size}>
					{faces}
				</AvatarGroup>
			))}
			<Panel aria-label="Panel">
				<AvatarGroup aria-label="The team" count={12} size="xl">
					{faces}
				</AvatarGroup>
			</Panel>
			<Panel aria-label="Tint" tone="mint">
				<AvatarGroup aria-label="The team" count={12} size="xl">
					{faces}
				</AvatarGroup>
			</Panel>
			<Panel aria-label="Accent" variant="hero">
				<AvatarGroup aria-label="The team" count={12} size="xl">
					{faces}
				</AvatarGroup>
			</Panel>
		</Stack>
	),
};
