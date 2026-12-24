import { useState } from "react";

import * as Ui from "../../../src";
import { image, products } from "../data";
import { useCopy } from "../locale";
import { useShop } from "../shop";

const entries = ["fresh", "audio", "wearables", "bags", "sale"] as const;
type Entry = (typeof entries)[number];
type Mode = "light" | "dark";

const Featured = () => {
	const t = useCopy();
	return (
		<Ui.Carousel
			aria-label={t.shop.featured}
			nextLabel={t.shop.next}
			position={t.shop.position}
			previousLabel={t.shop.previous}
		>
			{products.slice(0, 6).map(({ id, price }) => (
				<li key={id}>
					<figure className="store-feature">
						<img alt="" src={image(id)} />
						<figcaption>
							<strong>{t.products.names[id]}</strong>
							<Ui.Text tone="muted">{t.f.money(price)}</Ui.Text>
						</figcaption>
					</figure>
				</li>
			))}
		</Ui.Carousel>
	);
};

const shelf = [
	{ item: products[1], tone: "peach", narrow: "full" },
	{ item: products[3], tone: "mint", narrow: "half" },
	{ item: products[5], tone: "lavender", narrow: "half" },
] as const;

/** Three products as large tiles. Each one is a link. */
const Shelf = () => {
	const t = useCopy();
	return (
		<Ui.Bento>
			{shelf.map(({ item: { id, price }, narrow, tone }) => (
				<Ui.BentoItem key={id} columns={4} narrow={narrow}>
					<Ui.Tile
						description={t.f.money(price)}
						headingLevel={3}
						href="#storefront"
						image={image(id)}
						title={t.products.names[id]}
						tone={tone}
					/>
				</Ui.BentoItem>
			))}
		</Ui.Bento>
	);
};

/** The shop's home page as customers see it, with the menu and theme chosen beside it. */
const Preview = ({ mode, shown }: { mode: Mode; shown: ReadonlySet<Entry> }) => {
	const t = useCopy();
	return (
		<Ui.Panel aria-labelledby="preview-title">
			<Ui.PanelHeader>
				<Ui.Heading id="preview-title">{t.shop.preview}</Ui.Heading>
			</Ui.PanelHeader>
			<Ui.Theme className="store-preview" mode={mode}>
				<Ui.Cluster justify="between">
					<span className="store-wordmark">{t.header.brand}</span>
					<Ui.Navbar aria-label={t.shop.menuLabel} position="top">
						{entries
							.filter((entry) => shown.has(entry))
							.map((entry) => (
								<Ui.NavbarLink key={entry} active={entry === "fresh"} href="#storefront">
									{t.shop.entries[entry]}
								</Ui.NavbarLink>
							))}
						<Ui.NavbarLink count={t.f.count(2)} countLabel={t.shop.cartItems} href="#storefront">
							{t.shop.cart}
						</Ui.NavbarLink>
					</Ui.Navbar>
				</Ui.Cluster>
				<Ui.Stack gap="xs">
					<Ui.Heading level={3} size={2}>
						{t.shop.headline}
					</Ui.Heading>
					<Ui.Text tone="muted">{t.shop.intro}</Ui.Text>
				</Ui.Stack>
				<Featured />
				<Shelf />
			</Ui.Theme>
		</Ui.Panel>
	);
};

const Look = ({ mode, onMode }: { mode: Mode; onMode: (mode: Mode) => void }) => {
	const t = useCopy();
	return (
		<Ui.Panel aria-labelledby="look-title">
			<Ui.PanelHeader>
				<Ui.Heading id="look-title">{t.shop.look}</Ui.Heading>
			</Ui.PanelHeader>
			<Ui.Segmented aria-label={t.shop.look}>
				{(["light", "dark"] as const).map((value) => (
					<Ui.Radio
						key={value}
						checked={mode === value}
						label={t.shop[value]}
						name="storefront-mode"
						value={value}
						onChange={() => {
							onMode(value);
						}}
					/>
				))}
			</Ui.Segmented>
		</Ui.Panel>
	);
};

export const Storefront = () => {
	const t = useCopy();
	const { paused } = useShop();
	const [mode, setMode] = useState<Mode>("light");
	const [shown, setShown] = useState<ReadonlySet<Entry>>(() => new Set(["fresh", "audio"]));
	return (
		<section className="store-page store-shop" id="storefront" tabIndex={-1}>
			<Preview mode={mode} shown={shown} />
			<Ui.Stack gap="md">
				<Look mode={mode} onMode={setMode} />
				<Ui.Panel aria-labelledby="menu-title">
					<Ui.PanelHeader subtitle={t.shop.menuHint}>
						<Ui.Heading id="menu-title">{t.shop.menu}</Ui.Heading>
					</Ui.PanelHeader>
					{entries.map((entry) => (
						<Ui.Switch
							key={entry}
							checked={shown.has(entry)}
							label={t.shop.entries[entry]}
							name={`menu-${entry}`}
							onChange={() => {
								const others = [...shown].filter((item) => item !== entry);
								setShown(new Set(shown.has(entry) ? others : [...others, entry]));
							}}
						/>
					))}
				</Ui.Panel>
				<Ui.Status tone={paused ? "warning" : "success"}>{paused ? t.shop.paused : t.shop.live}</Ui.Status>
			</Ui.Stack>
		</section>
	);
};
