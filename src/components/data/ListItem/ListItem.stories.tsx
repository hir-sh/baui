import { example, translated } from "@stories/example";
import { fn } from "storybook/test";

import Button from "@/components/actions/Button";
import IconButton from "@/components/actions/IconButton";
import Menu from "@/components/actions/Menu";
import MenuItem from "@/components/actions/MenuItem";
import Badge from "@/components/data/Badge";
import List from "@/components/data/List";
import Dialog from "@/components/feedback/Dialog";
import Switch from "@/components/forms/Switch";
import Heading from "@/components/foundations/Heading";
import Icon from "@/components/foundations/Icon";
import VisuallyHidden from "@/components/foundations/VisuallyHidden";
import IconTile from "@/components/media/IconTile";

import ListItem from "./ListItem";

export default { title: "Data/ListItem", component: ListItem };

const calendar = (
	<IconTile tone="blue">
		<Icon>
			<path d="M5 6h14v14H5ZM5 10h14M9 4v4M15 4v4" />
		</Icon>
	</IconTile>
);

export const Playground = example(
	"ListItem",
	{
		chevron: true,
		description: "Spring opening hours, with two photos",
		href: "#post",
		meta: "Tue 09:00",
		title: "Opening hours post",
	},
	(props) => (
		<List>
			<ListItem
				{...props}
				media={calendar}
				trailing={<Badge tone="warning">{props.lang === "ar" ? "قيد الانتظار" : "Waiting"}</Badge>}
			/>
		</List>
	),
	{ onClick: { control: "select", options: ["None", "Action"], mapping: { None: undefined, Action: fn() } } },
);

export const Translated = translated(Playground, {
	description: "ساعات العمل الجديدة للربيع مع صورتين",
	meta: "الثلاثاء ٠٩:٠٠",
	title: "منشور ساعات العمل",
});

const sparkle = (
	<IconTile tone="lavender">
		<Icon>
			<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" />
		</Icon>
	</IconTile>
);

/** The open row, a row that needs attention, a disabled row, a long title and a static row with a switch. */
export const States = {
	render: () => (
		<List variant="divided">
			<ListItem
				description="Newsletter agent"
				href="#run-1"
				media={sparkle}
				meta="Mon 07:00"
				title="Weekly digest"
				selected
			/>
			<ListItem
				attention="warning"
				description="Skipped because the usage limit was reached"
				href="#run-2"
				media={sparkle}
				title="Website check"
				trailing={<Badge tone="warning">Skipped</Badge>}
			/>
			<ListItem description="Archived" href="#run-3" media={sparkle} title="Old outreach run" disabled />
			<ListItem
				description="A title that runs long wraps onto more lines and keeps the badge whole"
				href="#run-4"
				media={sparkle}
				title="Research for next week's focus on seasonal menus and opening hours"
				trailing={<Badge tone="success">Done</Badge>}
				chevron
			/>
			<ListItem description="Pauses all runs until you switch it back on">
				<Switch label="Agent switched on" defaultChecked />
			</ListItem>
		</List>
	),
};

const more = (
	<Icon>
		<path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth={3} />
	</Icon>
);

/** Rows that open and keep their own controls apart. The first one is a link with a menu, the second opens a dialog without scripts. The third is a download without controls. */
export const Actions = {
	render: () => (
		<>
			<List variant="cards">
				<ListItem
					actions={
						<>
							<IconButton
								aria-haspopup="menu"
								aria-label="More for Weekly digest"
								popoverTarget="digest-menu"
								variant="quiet"
							>
								{more}
							</IconButton>
							<Menu aria-label="More for Weekly digest" id="digest-menu" popover="auto">
								<MenuItem>Rename</MenuItem>
								<MenuItem>Archive</MenuItem>
							</Menu>
						</>
					}
					description="Newsletter agent"
					href="#run-1"
					media={sparkle}
					meta="Mon 07:00"
					title="Weekly digest"
				/>
				<ListItem
					actions={
						<Button variant="secondary">
							Run again<VisuallyHidden> Website check</VisuallyHidden>
						</Button>
					}
					attention="warning"
					description="Skipped because the usage limit was reached"
					media={sparkle}
					rowProps={{ command: "show-modal", commandfor: "check-details" }}
					title="Website check"
					trailing={<Badge tone="warning">Skipped</Badge>}
				/>
				<ListItem
					description="Text file, 1 KB"
					href="data:text/plain,Report"
					media={calendar}
					rowProps={{ download: "report.txt" }}
					title="December report"
				/>
			</List>
			<Dialog aria-labelledby="check-title" id="check-details">
				<Heading id="check-title">Website check</Heading>
				<p>The check starts again tomorrow at 07:00.</p>
				<form method="dialog">
					<Button type="submit">Close</Button>
				</form>
			</Dialog>
		</>
	),
};
