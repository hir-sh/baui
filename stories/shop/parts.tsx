import type { ReactNode } from "react";

import * as Ui from "../../src";
import type { Customer } from "./data/customers";
import type { State } from "./data/order";
import { imageOf, picture, type Product } from "./data/products";
import { useText } from "./text";

/** Line icons in the current text color. */
export const icon = (name: string) => (
	<Ui.Icon>
		<use href={`./forma-icons.svg#${name}`} />
	</Ui.Icon>
);

export const Portrait = ({ customer, size = "lg" }: { customer: Customer; size?: "lg" | "md" | "xl" }) => {
	const { of } = useText();
	const tones = ["mint", "blue", "peach", "lavender", "sand"] as const;
	return (
		<Ui.Avatar
			alt=""
			name={of(customer.name)}
			size={size}
			tone={tones[customer.id % tones.length] ?? "mint"}
			{...(customer.portrait !== undefined && { src: customer.portrait })}
		/>
	);
};

/** The first customers of a longer list by face, and how many more there are. */
export const Faces = ({ people }: { people: readonly Customer[] }) => {
	const { count, list, of, say } = useText();
	// A fourth face takes no more room than "+1".
	const shown = people.slice(0, people.length > 4 ? 3 : 4);
	const more = people.length - shown.length;
	const others = more > 0 ? [say(`${count(more)} more`, `${count(more)} غيرهم`)] : [];
	return (
		<Ui.AvatarGroup
			aria-label={list([...shown.map(({ given }) => of(given)), ...others])}
			count={more > 0 && count(more)}
			size="lg"
		>
			{shown.map((customer) => (
				<Portrait key={customer.id} customer={customer} />
			))}
		</Ui.AvatarGroup>
	);
};

/** The person who runs the shop. */
export const Owner = ({ size = "lg" }: { size?: "lg" | "xl" }) => (
	<Ui.Avatar alt="" size={size} src="./forma/profile.webp" />
);

export const Bell = ({ variant = "quiet" }: { variant?: "quiet" | "secondary" }) => {
	const { say } = useText();
	const label = say("Notifications", "الإشعارات");
	return (
		<Ui.IconButton aria-label={label} popoverTarget="notifications" tip={label} variant={variant}>
			{icon("bell")}
		</Ui.IconButton>
	);
};

/** A product on its tinted ground, for rows in lists and tables. */
export const Thumb = ({ name, product }: { name?: string | undefined; product: Product }) => {
	const image = name === undefined ? imageOf(product).image : picture(name);
	return image === undefined ? (
		<Ui.IconTile>{icon("package")}</Ui.IconTile>
	) : (
		<img alt="" className="shop-thumb" data-tone={product.tone} src={image} />
	);
};

const looks = {
	new: { tone: "warning", symbol: "clock" },
	packed: { tone: "info", symbol: "package" },
	sent: { tone: "info", symbol: "truck" },
	delivered: { tone: "success", symbol: "check" },
	returned: { symbol: "reset" },
} as const;

export const useStateName = () => {
	const { say } = useText();
	return (state: State) =>
		({
			new: say("To pack", "للتغليف"),
			packed: say("Packed", "مغلّف"),
			sent: say("On its way", "في الطريق"),
			delivered: say("Delivered", "تم التسليم"),
			returned: say("Returned", "مُرتجع"),
		})[state];
};

export const StateBadge = ({ state }: { state: State }) => {
	const name = useStateName();
	const { symbol, ...look } = looks[state];
	return (
		<Ui.Badge {...look} icon={icon(symbol)}>
			{name(state)}
		</Ui.Badge>
	);
};

/** The title of a page with what people do there most. */
export const PageHead = ({ actions, children }: { actions?: ReactNode; children: ReactNode }) => (
	<Ui.Cluster className="shop-head" justify="between">
		<Ui.Heading level={1}>{children}</Ui.Heading>
		{actions !== undefined && <Ui.Cluster gap="sm">{actions}</Ui.Cluster>}
	</Ui.Cluster>
);

/** A white tile with a title. */
export const Card = ({
	action,
	children,
	id,
	title,
}: {
	action?: ReactNode;
	children: ReactNode;
	id: string;
	title: ReactNode;
}) => (
	<Ui.Panel aria-labelledby={`${id}-title`}>
		<Ui.PanelHeader>
			<Ui.Heading id={`${id}-title`}>{title}</Ui.Heading>
			{action}
		</Ui.PanelHeader>
		{children}
	</Ui.Panel>
);

const toneOf = (good: boolean) => (good ? "positive" : "negative");

/** How a number moved since the period before, with the words a screen reader needs. */
export const useTrend = () => {
	const { change, say } = useText();
	return (share: number, goodUp = true) => {
		const [way, good] = share > 0 ? (["up", toneOf(goodUp)] as const) : (["down", toneOf(!goodUp)] as const);
		const flat = Math.abs(share) < 0.005;
		const amount = change(share);
		return {
			direction: flat ? "flat" : way,
			label: say(`${amount} compared with the period before`, `${amount} مقارنة بالفترة السابقة`),
			value: amount,
			tone: flat ? "neutral" : good,
		} as const;
	};
};

/** Leads from a short list of orders to the whole table, or to the rows of one customer in it. */
export const AllOrdersLink = ({ customer }: { customer?: number }) => {
	const { say } = useText();
	return (
		<Ui.Link href={customer === undefined ? "#orders/all" : `#orders/all/${String(customer)}`} variant="quiet">
			{say("All orders", "كل الطلبات")}
		</Ui.Link>
	);
};
