// Short examples that `baui-catalog show <Name>` prints. Parts of a page, code and media.
import {
	Audio,
	Button,
	Carousel,
	ChartLegend,
	Cluster,
	Code,
	CodeBlock,
	CopyButton,
	Dashboard,
	Divider,
	Heading,
	Heatmap,
	Icon,
	IconButton,
	Kbd,
	Panel,
	Stack,
	Status,
	StatusHistory,
	Text,
	Theme,
	Toolbar,
	Video,
} from "baui";
import { Archive, Printer } from "lucide-react";
import { useState } from "react";

export const ThemeExample = () => (
	// Once around the app. The colors of a brand go here and nowhere else.
	<Theme lang="en" style={{ "--baui-primary": "#2f6b4f" }}>
		<Text>The whole app stands in here.</Text>
	</Theme>
);

export const DashboardExample = () => (
	<Dashboard>
		<Panel aria-labelledby="orders-title">
			<Heading id="orders-title">Orders this week</Heading>
		</Panel>
		<Panel aria-labelledby="waiting-title">
			<Heading id="waiting-title">Waiting for you</Heading>
		</Panel>
	</Dashboard>
);

export const DividerExample = () => (
	<Stack>
		<Text>Total €198, paid by card</Text>
		<Divider />
		<Text>Leave the parcel with the neighbor on the second floor.</Text>
	</Stack>
);

export const ToolbarExample = () => {
	const [done, setDone] = useState("");
	return (
		<Cluster>
			<Toolbar aria-label="3 picked orders">
				<IconButton
					aria-label="Print 3 slips"
					tip="Print slips"
					variant="secondary"
					onClick={() => {
						setDone("3 slips are at the printer");
					}}
				>
					<Icon>
						<Printer />
					</Icon>
				</IconButton>
				<IconButton
					aria-label="Archive 3 orders"
					tip="Archive"
					variant="secondary"
					onClick={() => {
						setDone("3 orders archived");
					}}
				>
					<Icon>
						<Archive />
					</Icon>
				</IconButton>
			</Toolbar>
			<Status>{done}</Status>
		</Cluster>
	);
};

const ideas = ["Show the lamps in a dark room", "Thank the 100th customer", "Ask for a photo"];

export const CarouselExample = () => {
	const [planned, setPlanned] = useState<readonly string[]>([]);
	return (
		<Carousel
			aria-label="Ideas for the week"
			nextLabel="Next"
			position={(first, last, count) => `${String(first)}–${String(last)} of ${String(count)}`}
			previousLabel="Previous"
		>
			{ideas.map((idea) => (
				<li key={idea}>
					<Panel aria-label={idea}>
						<Stack>
							<Heading level={2}>{idea}</Heading>
							<Button
								aria-disabled={planned.includes(idea) || undefined}
								variant="secondary"
								onClick={() => {
									setPlanned([...new Set([...planned, idea])]);
								}}
							>
								{planned.includes(idea) ? "Planned" : "Plan it"}
							</Button>
						</Stack>
					</Panel>
				</li>
			))}
		</Carousel>
	);
};

export const CopyButtonExample = () => (
	<Cluster gap="sm">
		<Text>DHL 4021 5538 91</Text>
		<CopyButton copiedLabel="Copied" failedLabel="Not copied" value="4021553891" variant="quiet">
			Copy number
		</CopyButton>
	</Cluster>
);

export const CodeExample = () => (
	<Text>
		Add the voucher <Code>WINTER10</Code> at the checkout.
	</Text>
);

const snippet = '<script src="https://shop.example/chat.js" async></script>';

export const CodeBlockExample = () => (
	<CodeBlock
		actions={
			<CopyButton copiedLabel="Copied" failedLabel="Not copied" value={snippet} variant="quiet">
				Copy
			</CopyButton>
		}
		title="Chat on your website"
	>
		{snippet}
	</CodeBlock>
);

export const KbdExample = () => (
	<Text>
		Press <Kbd>?</Kbd> to see all shortcuts.
	</Text>
);

const labels = { mute: "Mute", pause: "Pause", play: "Play", seek: "Position" };

export const AudioExample = () => (
	<Audio
		captions={{ label: "English", src: "/media/message.vtt", srcLang: "en" }}
		labels={labels}
		src="/media/message.mp3"
	/>
);

export const VideoExample = () => (
	<Video
		captions={{ label: "English", src: "/media/tour.vtt", srcLang: "en" }}
		labels={{ ...labels, captions: "Captions", fullscreen: "Full screen" }}
		poster="/media/tour.webp"
		src="/media/tour.mp4"
	/>
);

const channels = [
	{ key: "online", label: "Online shop" },
	{ key: "market", label: "Market stall" },
];

export const ChartLegendExample = () => <ChartLegend series={channels} />;

export const HeatmapExample = () => (
	<Heatmap
		caption="Orders by weekday and time"
		columnLabel="Time"
		columns={["Morning", "Noon", "Evening"]}
		data={[
			{ label: "Friday", values: [4, 9, 21] },
			{ label: "Saturday", values: [12, 18, 33] },
			{ label: "Sunday", values: [15, 24, 41] },
		]}
		detailsLabel="Show the numbers"
		summary="Most orders come in on Sunday evening."
		valueLabel="Orders"
	/>
);

export const StatusHistoryExample = () => (
	<StatusHistory
		data={[
			{ label: "December 11" },
			{ label: "December 12", note: "Three parcels a day late", tone: "warning" },
			{ label: "December 13" },
			{ label: "December 14" },
		]}
		detailsLabel="1 day with late parcels"
		fineLabel="All on time"
		label="Parcels"
		summary="On time on 3 of 4 days"
	/>
);
