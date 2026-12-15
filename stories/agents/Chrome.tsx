import "./agents.css";

import type { ReactNode } from "react";

import * as Ui from "../../src";
import { icon, type IconName } from "./icons";

export type Screen = "home" | "calendar" | "inbox" | "site" | "agents";

const destinations: readonly (readonly [Screen, string, IconName, number?])[] = [
	["home", "Home", "home"],
	["calendar", "Calendar", "calendar"],
	["inbox", "Inbox", "mail", 2],
	["site", "Website", "browser"],
	["agents", "Agents", "agent"],
];

// Logo first and the name in its own element, so the icon rail keeps only the logo.
const brand = (
	<>
		<Ui.IconTile size="sm" tone="lavender">
			{icon("sparkle")}
		</Ui.IconTile>
		<span className="agents-brand">Studio</span>
	</>
);

const footer = (
	<Ui.Stack className="agents-status">
		<Ui.Badge icon={icon("check")} tone="success">
			Jobs OK
		</Ui.Badge>
		<Ui.Text size="sm" tone="muted">
			4 agents on track, 1 taking a break
		</Ui.Text>
	</Ui.Stack>
);

const Navigation = ({ screen }: { screen: Screen }) => (
	<Ui.Navbar aria-label="Studio" brand={brand} footer={footer} position="auto-sidebar">
		{destinations.map(([id, label, symbol, count]) => (
			<Ui.NavbarLink
				key={id}
				active={id === screen}
				{...(count === undefined ? {} : { count, countLabel: `${String(count)} waiting` })}
				href={`#${id}`}
				icon={icon(symbol)}
			>
				{label}
			</Ui.NavbarLink>
		))}
	</Ui.Navbar>
);

const Header = ({ back }: { back?: string | undefined }) => (
	<header className="agents-header">
		{back === undefined ? null : (
			<div className="agents-back">
				<Ui.Link href={`#${back.toLowerCase()}`} variant="secondary">
					{icon("back")}
					{back}
				</Ui.Link>
			</div>
		)}
		<Ui.Button className="agents-search" command="show-modal" commandfor="search" variant="secondary">
			{icon("search")}
			Search
			<Ui.Kbd>
				<Ui.Kbd>Ctrl</Ui.Kbd> + <Ui.Kbd>K</Ui.Kbd>
			</Ui.Kbd>
		</Ui.Button>
		<Ui.Cluster className="agents-actions">
			<Ui.IconButton aria-label="Notifications, 3 new" command="show-modal" commandfor="notifications">
				{icon("bell")}
			</Ui.IconButton>
			<Ui.Avatar alt="Your account" name="Mara Quinn" tone="peach" />
		</Ui.Cluster>
	</header>
);

/** The app frame: navigation that docks on phones and stands beside the page on desktops, a header and the page. */
export const Chrome = ({ back, children, screen }: { back?: string; children: ReactNode; screen: Screen }) => (
	<Ui.Shell className="agents" lang="en">
		<Navigation screen={screen} />
		<Header back={back} />
		<main className="agents-main" id="main" tabIndex={-1}>
			{children}
		</main>
	</Ui.Shell>
);
