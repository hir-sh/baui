import type { ComponentProps, ReactNode } from "react";

import * as Ui from "../src";

type Order = readonly [name: string, text: string, tone: "blue" | "mint" | "peach"];

const parts = (
	texts: { all: string; note: string; order: string; title: string },
	orders: readonly Order[],
	facts: readonly (readonly [string, string])[],
): { back: ComponentProps<typeof Ui.Link>; children: ReactNode; list: ReactNode } => ({
	back: { children: texts.all, href: "#orders" },
	list: (
		<Ui.Stack>
			<Ui.Heading>{texts.title}</Ui.Heading>
			<Ui.List aria-label={texts.title}>
				{orders.map(([name, text, tone], index) => (
					<Ui.ListItem
						key={name}
						description={text}
						href={`#${String(index)}`}
						media={<Ui.Avatar alt="" name={name} size="lg" tone={tone} />}
						selected={index === 0}
						title={name}
					/>
				))}
			</Ui.List>
		</Ui.Stack>
	),
	children: (
		<Ui.Stack>
			<Ui.Heading size={1}>{orders[0]?.[0]}</Ui.Heading>
			<Ui.Panel aria-labelledby="split-order">
				<Ui.PanelHeader>
					<Ui.Heading id="split-order" level={3}>
						{texts.order}
					</Ui.Heading>
				</Ui.PanelHeader>
				<Ui.DescriptionList align="end">
					{facts.map(([term, value]) => (
						<div key={term}>
							<dt>{term}</dt>
							<dd>{value}</dd>
						</div>
					))}
				</Ui.DescriptionList>
			</Ui.Panel>
			<Ui.Panel tone="sand">{texts.note}</Ui.Panel>
		</Ui.Stack>
	),
});

/** The list, the open order and the way back of a SplitLayout, in both directions. */
export const splitOrders = {
	en: parts(
		{
			all: "All orders",
			note: "It is a present. Please leave the prices out.",
			order: "Order 2046",
			title: "Orders",
		},
		[
			["Maya Bennett", "Lune vase", "peach"],
			["James Wilson", "Column side table", "blue"],
			["Amelia Scott", "2 Ada chairs", "mint"],
		],
		[
			["Lune vase", "£61"],
			["Shipping", "£6"],
			["Total", "£67"],
		],
	),
	ar: parts(
		{
			all: "كل الطلبات",
			note: "إنها هدية. من فضلكم لا تضعوا الأسعار.",
			order: "الطلب ٢٠٤٦",
			title: "الطلبات",
		},
		[
			["مايا بينيت", "مزهرية لون", "peach"],
			["جيمس ويلسون", "طاولة كولوم الجانبية", "blue"],
			["أميليا سكوت", "كرسيان من آدا", "mint"],
		],
		[
			["مزهرية لون", "٦١ £"],
			["الشحن", "٦ £"],
			["الإجمالي", "٦٧ £"],
		],
	),
};
