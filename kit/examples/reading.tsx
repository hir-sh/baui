// Short examples that `baui-catalog show <Name>` prints. Pictures and text people read.
import {
	Alert,
	AsideLayout,
	Avatar,
	Cluster,
	Gallery,
	Heading,
	Link,
	Panel,
	Picture,
	Prose,
	Quote,
	Stack,
	Stars,
	Steps,
	TableOfContents,
	Text,
} from "baui";

export const PictureExample = () => (
	<Picture
		alt="A reading corner with an oak chair below a window"
		caption="The Falun chair in smoked oak"
		ratio="landscape"
		src="/photos/reading-corner.webp"
	/>
);

export const GalleryExample = () => (
	<Gallery
		aria-label="Pictures of the Falun chair"
		labels={{
			close: "Close",
			next: "Next picture",
			open: "Enlarge",
			position: (current, count) => [current, count].join(" of "),
			previous: "Previous picture",
		}}
		pictures={[
			{ alt: "The chair from the front", src: "/photos/chair-front.webp" },
			{ alt: "The woven seat up close", src: "/photos/chair-seat.webp" },
			{ alt: "The chair at a dining table", src: "/photos/chair-table.webp" },
		]}
	/>
);

export const StarsExample = () => (
	<Stars label="4.6 out of 5 stars" value={4.6}>
		4.6 · <Link href="#reviews">128 reviews</Link>
	</Stars>
);

export const QuoteExample = () => (
	<Quote
		by="Ines Moreau"
		detail="Runs a bakery with 14 people"
		media={<Avatar alt="" name="Ines Moreau" size="xl" />}
		size="lg"
	>
		We close the books on Friday now, not on Sunday night.
	</Quote>
);

export const StepsExample = () => (
	<Steps
		steps={[
			{ title: "Open your order", content: "The link is in the email we sent you." },
			{ title: "Choose what goes back", content: "You can keep some of it. We take the rest off the bill." },
			{ title: "Print the label and stick it on the box" },
		]}
	/>
);

const parts = [
	{ href: "#unpack", label: "Unpack the lamp" },
	{ href: "#bulb", label: "Change the bulb" },
	{ href: "#clean", label: "Clean the shade" },
] as const;

export const TableOfContentsExample = () => (
	// On a phone the contents stand above the article, and beside it on a wide screen.
	<AsideLayout aside={<TableOfContents aria-label="On this page" items={parts} />} narrow="before">
		<Panel>
			<Prose>
				<h2 id="unpack">Unpack the lamp</h2>
				<p>Lift the shade out first. The base is heavy.</p>
				<h2 id="bulb">Change the bulb</h2>
				<p>Pull the plug and let the bulb cool down for ten minutes.</p>
				<h2 id="clean">Clean the shade</h2>
				<p>A dry cloth is enough. Water leaves marks on linen.</p>
			</Prose>
		</Panel>
	</AsideLayout>
);

export const ProseExample = () => (
	<Prose>
		<p>
			A lamp can go back within 30 days. You do not need the box, and <a href="#money">we pay the postage</a>.
		</p>
		<h2>What goes into the parcel</h2>
		<ul>
			<li>The lamp with its bulb</li>
			<li>A note with the number of your order</li>
		</ul>
		<Alert heading="Glass shades" role="note" tone="info">
			Wrap them in two layers of paper.
		</Alert>
		<h2 id="money">When the money arrives</h2>
		<p>Three to five days after the parcel reached us.</p>
	</Prose>
);

export const AsideLayoutExample = () => (
	<AsideLayout
		aside={
			<Panel aria-labelledby="order-title">
				<Stack>
					<Heading id="order-title">Your order</Heading>
					<Cluster justify="between">
						<Text>2 lamps</Text>
						<Text>€378</Text>
					</Cluster>
					<Link href="#payment" variant="primary">
						Go to payment
					</Link>
				</Stack>
			</Panel>
		}
	>
		<Panel aria-labelledby="address-title">
			<Heading id="address-title">Where should it go?</Heading>
			<Text>Ines Moreau, Hafenstraße 12, 89073 Ulm</Text>
		</Panel>
	</AsideLayout>
);
