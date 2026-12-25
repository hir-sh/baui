import * as Ui from "../../../src";
import { Bell, icon, Owner } from "../parts";
import type { Route } from "../route";
import { useText } from "../text";
import { useCount } from "./counts";
import { places, split } from "./places";

const Logo = () => (
	<svg aria-hidden="true" className="shop-logo" viewBox="0 0 36 36">
		<path d="M10 4h22l-4 8H9.500a4 4 0 0 0-3 1.400zM6 15h20l-4 8H5.500a4 4 0 0 0-3 1.400zM3 26h11l-4 8H2z" />
	</svg>
);

export const Navigation = ({ id, page }: Route) => {
	const { of, say } = useText();
	const countOf = useCount();
	return (
		<Ui.Sidebar
			aria-label={say("Shop", "المتجر")}
			brand={
				<>
					<Logo />
					<span className="shop-wordmark">Forma</span>
				</>
			}
			className="shop-sidebar"
			closeLabel={say("Close menu", "إغلاق القائمة")}
			collapsed={(split.includes(page) && id?.startsWith("all") !== true) || "auto"}
			menuLabel={say("Menu", "القائمة")}
			pinned={
				<>
					<Ui.SidebarLink active={page === "settings"} href="#settings" icon={<Owner />}>
						{say("Elena", "إيلينا")}
					</Ui.SidebarLink>
					<li>
						<Bell />
					</li>
				</>
			}
			search={
				<Ui.Button
					aria-keyshortcuts="Control+K"
					command="show-modal"
					commandfor="search"
					startIcon={icon("search")}
					tip={say("Search the shop, Ctrl K", "ابحث في المتجر، Ctrl K")}
					variant="quiet"
				>
					{say("Search", "بحث")}
				</Ui.Button>
			}
		>
			{places.slice(0, 7).map(([place, name, symbol]) => (
				<Ui.SidebarLink
					key={place}
					active={place === page}
					href={`#${place}`}
					icon={icon(symbol)}
					{...countOf(place)}
				>
					{of(name)}
				</Ui.SidebarLink>
			))}
		</Ui.Sidebar>
	);
};
