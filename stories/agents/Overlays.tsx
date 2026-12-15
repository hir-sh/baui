import { useState } from "react";

import * as Ui from "../../src";
import { notifications } from "./data";
import { icon } from "./icons";

const closeButton = (target: string) => (
	<Ui.IconButton aria-label="Close" command="close" commandfor={target} variant="quiet">
		{icon("close")}
	</Ui.IconButton>
);

const reasons = ["Wrong tone", "Wrong photo", "Not this week", "Something else"];

/** A bottom sheet to approve a post, with optional reasons before a decline. */
const Approve = () => (
	<Ui.Drawer aria-labelledby="approve-title" edge="bottom" id="approve">
		<Ui.Stack>
			<Ui.Cluster justify="between">
				<Ui.Heading id="approve-title">New opening hours from Monday</Ui.Heading>
				{closeButton("approve")}
			</Ui.Cluster>
			<Ui.Text tone="muted">Sat 12 Dec, 11:30 · 5 slides</Ui.Text>
			<Ui.Text>
				From Monday we open at 7:30 and stay until 18:00, Saturdays until 16:00. Come early for the first bake.
			</Ui.Text>
			<form method="dialog">
				<Ui.Stack>
					<Ui.ChipGroup legend="Why not? Optional, it helps the agent pick better.">
						{reasons.map((reason) => (
							<Ui.Chip key={reason} name="reason" type="radio" value={reason}>
								{reason}
							</Ui.Chip>
						))}
					</Ui.ChipGroup>
					<Ui.Button type="submit" value="approve" variant="primary">
						{icon("check")}
						Approve post
					</Ui.Button>
					<Ui.Button type="submit" value="decline" variant="secondary">
						Decline
					</Ui.Button>
				</Ui.Stack>
			</form>
		</Ui.Stack>
	</Ui.Drawer>
);

const groups = [
	["Posts", "camera", ["New opening hours from Monday", "Spring menu, first look", "Oat latte art in three steps"]],
	["Conversations", "mail", ["Noor Haddad, group booking", "Lena Park, terrace heating", "Ivy Chen, allergy list"]],
	["Pages", "browser", ["Opening hours", "Terrace", "Spring menu"]],
	["Agents and screens", "agent", ["Social agent", "Website agent", "Notification settings"]],
] as const;

/** Search across the app from the header button or Ctrl+K, grouped by kind. */
const Search = () => (
	<Ui.CommandPalette
		aria-label="Search"
		closeLabel="Close"
		empty="No results"
		groups={groups.map(([label, symbol, items]) => ({
			label,
			items: items.map((item) => ({ id: item, label: item, href: `#${symbol}`, icon: icon(symbol) })),
		}))}
		id="search"
		placeholder="Search posts, pages, mail and agents"
		shortcut="k"
	/>
);

/** Notifications in a side panel: what needs you first, then what happened. */
const Notifications = () => (
	<Ui.Drawer aria-labelledby="notifications-title" edge="end" id="notifications">
		<Ui.Stack>
			<Ui.Cluster justify="between">
				<Ui.Heading id="notifications-title">Notifications</Ui.Heading>
				<Ui.Cluster>
					<Ui.Button variant="secondary">Mark all read</Ui.Button>
					{closeButton("notifications")}
				</Ui.Cluster>
			</Ui.Cluster>
			{(
				[
					["Needs you", notifications.now],
					["Earlier", notifications.earlier],
				] as const
			).map(([group, rows]) => (
				<Ui.List key={group} heading={group} variant="divided">
					{rows.map((row) => (
						<Ui.ListItem
							key={row.id}
							description={row.time}
							href={`#${row.id}`}
							media={<Ui.IconTile tone={row.tone}>{icon(row.icon)}</Ui.IconTile>}
							title={row.title}
						/>
					))}
				</Ui.List>
			))}
			<Ui.Link href="#settings" variant="secondary">
				Notification settings
			</Ui.Link>
		</Ui.Stack>
	</Ui.Drawer>
);

/** A short message after an action, above the dock on phones. */
const Message = ({ stopped }: { stopped: boolean }) => {
	const [shown, setShown] = useState(stopped);
	return (
		<Ui.Toast>
			{shown && (
				<>
					The mail agent stopped. Replies wait until you sign in again.
					<Ui.IconButton
						aria-label="Dismiss"
						variant="quiet"
						onClick={() => {
							setShown(false);
						}}
					>
						{icon("close")}
					</Ui.IconButton>
				</>
			)}
		</Ui.Toast>
	);
};

export const Overlays = ({ stopped }: { stopped: boolean }) => (
	<>
		<Approve />
		<Search />
		<Notifications />
		<Message stopped={stopped} />
	</>
);
