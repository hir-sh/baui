import * as Ui from "../../../src";
import { icon } from "../parts";
import type { Page } from "../route";
import { useText } from "../text";
import { useCount } from "./counts";
import { dock, places } from "./places";

/** Phones keep the four pages of every day in reach of the thumb. The others stand behind "More". */
export const Dock = ({ page }: { page: Page }) => {
	const { of, say } = useText();
	const countOf = useCount();
	return (
		<Ui.Navbar aria-label={say("Shop", "المتجر")} className="shop-dock">
			{places
				.filter(([place]) => dock.includes(place))
				.map(([place, name, symbol]) => (
					<Ui.NavbarLink
						key={place}
						active={place === page}
						href={`#${place}`}
						icon={icon(symbol)}
						{...(place !== page && countOf(place))}
					>
						{of(name)}
					</Ui.NavbarLink>
				))}
			<Ui.NavbarLink active={!dock.includes(page)} href="#more" icon={icon("more")}>
				{say("More", "المزيد")}
			</Ui.NavbarLink>
		</Ui.Navbar>
	);
};

/** The pages that have no place in the dock of a phone. */
export const More = () => {
	const { of, say } = useText();
	return (
		<Ui.Stack>
			<Ui.Cluster className="shop-head" justify="between">
				<Ui.Heading level={1}>{say("More", "المزيد")}</Ui.Heading>
				<Ui.IconButton aria-label={say("Search", "بحث")} command="show-modal" commandfor="search">
					{icon("search")}
				</Ui.IconButton>
			</Ui.Cluster>
			<Ui.Panel>
				<Ui.List variant="divided">
					{places
						.filter(([place]) => !dock.includes(place))
						.map(([place, name, symbol]) => (
							<Ui.ListItem key={place} href={`#${place}`} media={icon(symbol)} title={of(name)} chevron />
						))}
				</Ui.List>
			</Ui.Panel>
		</Ui.Stack>
	);
};
