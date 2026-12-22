import * as Ui from "../../src";
import { image, navigation, type Page } from "./data";
import { icon } from "./icons";
import { useCopy } from "./locale";
import { useRail } from "./page";
import { Search } from "./Search";
import { useShop } from "./shop";

const logo = (
	<svg aria-hidden="true" className="store-logo" viewBox="0 0 36 36">
		<path d="M3 13 8 4q1-2 4-2h23l-5 9q-1 2-4 2ZM2 26l5-9q1-2 4-2h16l-5 9q-1 2-4 2Z" />
		<path d="M2 28h13l-3 5q-1 2-4 2H0Z" />
	</svg>
);

// Beside the page on wider screens, only icons on tablets, and a drawer behind the header's menu button on phones.
export const Navigation = ({ page }: { page: Page }) => {
	const t = useCopy();
	const { paused } = useShop();
	const rail = useRail();
	const link = (id: Page, symbol?: string) => (
		<Ui.SidebarLink key={id} active={id === page} href={`#${id}`} icon={symbol === undefined ? null : icon(symbol)}>
			{t.nav[id]}
		</Ui.SidebarLink>
	);
	return (
		<Ui.Sidebar
			aria-label={t.nav.label}
			brand={
				<>
					{logo}
					<span className="store-wordmark">{t.header.brand}</span>
				</>
			}
			closeLabel={t.nav.closeMenu}
			footer={
				<Ui.Badge icon={icon(paused ? "clock" : "check")} tone={paused ? "warning" : "success"}>
					{paused ? t.nav.closed : t.nav.open}
				</Ui.Badge>
			}
			menuLabel={t.nav.menu}
			{...rail}
		>
			{navigation.map((section) =>
				"page" in section ? (
					link(section.page, section.symbol)
				) : (
					<Ui.SidebarGroup
						key={section.group}
						icon={icon(section.symbol)}
						label={t.nav[section.group]}
						open={section.pages.includes(page)}
					>
						{section.pages.map((id) => link(id))}
					</Ui.SidebarGroup>
				),
			)}
		</Ui.Sidebar>
	);
};

const Updates = () => {
	const t = useCopy();
	return (
		<Ui.Popover aria-label={t.header.notifications} id="updates">
			<Ui.Heading>{t.header.notifications}</Ui.Heading>
			{t.header.updates.map(({ text, when }) => (
				<p key={text}>
					{text}
					<br />
					<small>{when}</small>
				</p>
			))}
		</Ui.Popover>
	);
};

const Profile = () => {
	const t = useCopy();
	return (
		<Ui.Popover aria-label={t.header.profile} id="profile">
			<Ui.Heading>{t.header.name}</Ui.Heading>
			<p>
				{t.header.role}
				<br />
				<small>olivia@forma.example</small>
			</p>
			<Ui.Divider />
			<Ui.Link
				href="#settings"
				variant="quiet"
				onClick={({ currentTarget }) => {
					currentTarget.closest<HTMLElement>("[popover]")?.hidePopover();
				}}
			>
				{t.nav.settings} {icon("arrow")}
			</Ui.Link>
			<Ui.Button className="phone" popoverTarget="preferences" variant="secondary">
				{t.header.display}
			</Ui.Button>
			<Ui.Button
				className="phone"
				command="show-modal"
				commandfor="search"
				startIcon={icon("search")}
				variant="secondary"
			>
				{t.search.label}
			</Ui.Button>
		</Ui.Popover>
	);
};

const Account = () => {
	const t = useCopy();
	return (
		<Ui.Cluster className="store-actions">
			<Search />
			<Ui.IconButton aria-label={t.header.display} className="desktop" popoverTarget="preferences">
				{icon("gear")}
			</Ui.IconButton>
			<Ui.Popover aria-labelledby="settings-title" id="preferences">
				<Ui.Heading id="settings-title">{t.header.display}</Ui.Heading>
				<Ui.Switch label={t.header.illustrations} name="illustrations" defaultChecked />
				<Ui.Switch label={t.header.portraits} name="portraits" defaultChecked />
			</Ui.Popover>
			<label className="store-mode">
				<input aria-label={t.header.scheme} className="baui-sr" type="checkbox" />
				{icon("moon")}
				{icon("sun")}
			</label>
			<Ui.IconButton aria-label={t.header.alerts} className="store-alert" popoverTarget="updates">
				{icon("bell")}
			</Ui.IconButton>
			<Updates />
			<Ui.IconButton aria-label={t.header.profile} popoverTarget="profile">
				<Ui.Avatar alt="" src={image("profile")} />
			</Ui.IconButton>
			<Profile />
		</Ui.Cluster>
	);
};

export const Header = () => {
	const t = useCopy();
	return (
		<header className="store-bar">
			<a aria-label={t.header.home} className="store-brand" href="#overview">
				{logo}
				<span className="store-wordmark">{t.header.brand}</span>
			</a>
			<Account />
		</header>
	);
};
