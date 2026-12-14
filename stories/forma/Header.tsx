import * as Ui from "../../src";
import { image, periods } from "./data";

export const icon = (name: string) => (
	<Ui.Icon>
		<use href={`./forma-icons.svg#${name}`} />
	</Ui.Icon>
);

const destinations = [
	["Overview", "grid"],
	["Analytics", "stats"],
	["Orders", "bag"],
	["Products", "package"],
] as const;

const Navigation = () => (
	<Ui.Navbar aria-label="Store">
		{destinations.map(([name, symbol]) => (
			<Ui.NavbarLink key={name} href={`#${name.toLowerCase()}`} icon={icon(symbol)}>
				{name}
				<Ui.VisuallyHidden className="current"> (current)</Ui.VisuallyHidden>
			</Ui.NavbarLink>
		))}
	</Ui.Navbar>
);

const Account = () => (
	<Ui.Cluster className="store-actions">
		<Ui.IconButton aria-label="Display settings" className="desktop" popoverTarget="preferences">
			{icon("gear")}
		</Ui.IconButton>
		<Ui.Popover aria-labelledby="settings-title" id="preferences">
			<Ui.Heading id="settings-title">Display settings</Ui.Heading>
			<Ui.Switch label="Show illustrations" name="illustrations" defaultChecked />
			<Ui.Switch label="Show customer photos" name="portraits" defaultChecked />
		</Ui.Popover>
		<label className="store-mode">
			<input aria-label="Reverse color scheme" className="baui-sr" type="checkbox" />
			{icon("moon")}
			{icon("sun")}
		</label>
		<Ui.IconButton aria-label="Notifications, two updates" className="store-alert" popoverTarget="updates">
			{icon("bell")}
		</Ui.IconButton>
		<Ui.Popover aria-label="Notifications" id="updates">
			<Ui.Heading>Notifications</Ui.Heading>
			<p>
				Order #1048 was delivered.
				<br />
				<small>10 minutes ago</small>
			</p>
			<p>
				AirPods Max passed 120 sales this month.
				<br />
				<small>1 hour ago</small>
			</p>
		</Ui.Popover>
		<Ui.IconButton aria-label="Your profile" popoverTarget="profile">
			<Ui.Avatar alt="" src={image("profile")} />
		</Ui.IconButton>
		<Ui.Popover aria-label="Your profile" id="profile">
			<Ui.Heading>Olivia Brooks</Ui.Heading>
			<p>
				Store administrator
				<br />
				<small>olivia@forma.example</small>
			</p>
			<Ui.Button className="phone" popoverTarget="preferences" variant="secondary">
				Display settings
			</Ui.Button>
		</Ui.Popover>
	</Ui.Cluster>
);

export const Header = () => (
	<header className="store-bar">
		<a aria-label="Forma home" className="store-brand" href="#overview">
			<svg aria-hidden="true" viewBox="0 0 36 36">
				<path d="M3 13 8 4q1-2 4-2h23l-5 9q-1 2-4 2ZM2 26l5-9q1-2 4-2h16l-5 9q-1 2-4 2Z" />
				<path d="M2 28h13l-3 5q-1 2-4 2H0Z" />
			</svg>
			Forma
		</a>
		<Navigation />
		<Account />
	</header>
);

export const Title = () => (
	<Ui.Cluster className="store-title" justify="between">
		<Ui.Heading level={1}>
			<span className="home-only">
				<span className="desktop">Store overview</span>
				<span className="phone">Overview</span>
			</span>
			{destinations.slice(1).map(([name]) => (
				<span key={name} className={`${name.toLowerCase()}-only`}>
					{name}
				</span>
			))}
		</Ui.Heading>
		<Ui.Cluster className="store-range">
			<Ui.Select aria-label="Reporting period" icon={icon("cal")} name="period" variant="period">
				<option value="fortnight">{periods.fortnight.range}</option>
				<option value="week">{periods.week.range}</option>
			</Ui.Select>
			{Object.entries(periods).map(([key, { href }]) => (
				<Ui.Link
					key={key}
					aria-label="Export revenue as CSV"
					className={`export ${key}`}
					download={`revenue-${key}.csv`}
					href={href}
					variant="primary"
				>
					{icon("download")}
					<span className="desktop">Export</span>
				</Ui.Link>
			))}
		</Ui.Cluster>
	</Ui.Cluster>
);
