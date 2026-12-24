import "../forma/layout.css";

import { useState } from "react";

import * as Ui from "../../src";
import { composer as arabicComposer } from "../arabic";
import { periods } from "../forma/chart";
import { ar } from "../forma/copy/ar";
import { en } from "../forma/copy/en";
import { image } from "../forma/data";
import { icon } from "../forma/icons";
import type { Copy } from "../forma/locale";
import { composer } from "../messaging";

const words = {
	en: {
		menu: { "aria-label": "Store", menuLabel: "Menu", closeLabel: "Close menu" },
		pages: ["Home", "Orders", "Products", "Inbox", "Customers", "Calendar", "Analytics"],
		hello: "Good morning, Olivia",
		create: "Create",
		pack: ["4 orders to pack", "Courier comes at 4 PM", "Start packing"],
		sales: ["Sales", "Week", "2 weeks"],
		message: [
			"Maya Bennett",
			"3 hours ago",
			"Do the Arc headphones also come in black? They would be a present for my sister.",
		],
		answers: ["Yes, from January", "Not yet"],
		send: "Send",
		low: ["Arc headphones", "4 left, gone by Friday", "Order 40"],
		today: "Today",
		plan: [
			["10:00", "Call with the supplier", "Prices for spring"],
			["12:30", "Lunch with Noah", "Harbour café"],
			["16:00", "Courier picks up", "4 parcels"],
			["18:00", "Winter sale starts", "12 products, 20% off"],
		],
		best: ["Selling best", "Retro sneakers", "76 sold"],
	},
	ar: {
		menu: { "aria-label": "المتجر", menuLabel: "القائمة", closeLabel: "إغلاق القائمة" },
		pages: ["الرئيسية", "الطلبات", "المنتجات", "الرسائل", "العملاء", "التقويم", "التحليلات"],
		hello: "صباح الخير، أوليفيا",
		create: "إنشاء",
		pack: ["٤ طلبات للتغليف", "يصل المندوب الساعة ٤ مساءً", "ابدأ التغليف"],
		sales: ["المبيعات", "أسبوع", "أسبوعان"],
		message: ["مايا بينيت", "قبل ٣ ساعات", "هل تتوفر سماعات آرك باللون الأسود أيضًا؟ أريدها هدية لأختي."],
		answers: ["نعم، ابتداءً من يناير", "ليس بعد"],
		send: "إرسال",
		low: ["سماعات آرك", "بقي ٤ وتنفد يوم الجمعة", "اطلب ٤٠"],
		today: "اليوم",
		plan: [
			["١٠:٠٠", "مكالمة مع المورّد", "أسعار الربيع"],
			["١٢:٣٠", "غداء مع نوح", "مقهى الميناء"],
			["١٦:٠٠", "المندوب يستلم الطرود", "٤ طرود"],
			["١٨:٠٠", "بداية تخفيضات الشتاء", "١٢ منتجًا بخصم ٢٠٪"],
		],
		best: ["الأكثر مبيعًا", "حذاء ريترو الرياضي", "بيع منه ٧٦"],
	},
} as const;

type Words = (typeof words)[keyof typeof words];

const Sales = ({ t, text: { sales } }: { t: Copy; text: Words }) => {
	const { fortnight, week } = periods(t);
	const [range, setRange] = useState("fortnight");
	return (
		<Ui.Panel aria-labelledby="sales-title">
			<Ui.PanelHeader>
				<Ui.Heading id="sales-title">{sales[0]}</Ui.Heading>
				<Ui.Segmented
					aria-label={sales[0]}
					options={[
						{ label: sales[1], value: "week" },
						{ label: sales[2], value: "fortnight" },
					]}
					value={range}
					onValueChange={setRange}
				/>
			</Ui.PanelHeader>
			<Ui.Chart {...(range === "week" ? week : fortnight).chart} variant="line" overview />
		</Ui.Panel>
	);
};

const Message = ({ lang, text }: { lang: keyof typeof words; text: Words }) => {
	const [name, when, question] = text.message;
	return (
		<Ui.Panel aria-labelledby="message-title" tone="peach">
			<Ui.Stack gap="lg">
				<Ui.Cluster>
					<Ui.Avatar alt="" name={name} size="lg" src={image("maya")} />
					<div>
						<Ui.Heading id="message-title" size={3}>
							{name}
						</Ui.Heading>
						<Ui.Text size="md">{when}</Ui.Text>
					</div>
				</Ui.Cluster>
				<Ui.Heading level={3} size={2}>
					{question}
				</Ui.Heading>
				<Ui.Cluster>
					{text.answers.map((answer) => (
						<Ui.Button key={answer} variant="secondary">
							{answer}
						</Ui.Button>
					))}
				</Ui.Cluster>
				<Ui.ChatComposer {...(lang === "ar" ? arabicComposer : composer)} hideLabel>
					<Ui.IconButton aria-label={text.send} type="submit" variant="primary">
						{icon("arrow")}
					</Ui.IconButton>
				</Ui.ChatComposer>
			</Ui.Stack>
		</Ui.Panel>
	);
};

const Plan = ({ text }: { text: Words }) => (
	<Ui.Panel aria-labelledby="today-title">
		<Ui.PanelHeader>
			<Ui.Heading id="today-title">{text.today}</Ui.Heading>
		</Ui.PanelHeader>
		<Ui.DescriptionList>
			{text.plan.map(([time, what, detail]) => (
				<div key={time}>
					<dt>{time}</dt>
					<dd>
						<Ui.Stack gap="none">
							{what} <small>{detail}</small>
						</Ui.Stack>
					</dd>
				</div>
			))}
		</Ui.DescriptionList>
	</Ui.Panel>
);

const symbols = ["grid", "bag", "package", "mail", "users", "cal", "stats"];

const Tiles = ({ lang, text }: { lang: keyof typeof words; text: Words }) => (
	<Ui.Bento>
		<Ui.BentoItem rows={2}>
			<Ui.Tile image={image("orders")} title={text.pack[0]} tone="mint" value={text.pack[1]}>
				<Ui.Button>{text.pack[2]}</Ui.Button>
			</Ui.Tile>
		</Ui.BentoItem>
		<Ui.BentoItem rows={2}>
			<Sales t={lang === "ar" ? ar : en} text={text} />
		</Ui.BentoItem>
		<Ui.BentoItem columns={4} rows={2}>
			<Message lang={lang} text={text} />
		</Ui.BentoItem>
		<Ui.BentoItem columns={4}>
			<Ui.Tile description={text.low[1]} image={image("headphones")} title={text.low[0]} tone="blue">
				<Ui.Button>{text.low[2]}</Ui.Button>
			</Ui.Tile>
		</Ui.BentoItem>
		<Ui.BentoItem columns={4} rows={2}>
			<Plan text={text} />
		</Ui.BentoItem>
		<Ui.BentoItem columns={4}>
			<Ui.Tile
				description={text.best[1]}
				href="#products"
				image={image("sneakers")}
				title={text.best[0]}
				tone="lavender"
			>
				{text.best[2]}
			</Ui.Tile>
		</Ui.BentoItem>
	</Ui.Bento>
);

/** The home page of a shop's back office. */
export const Home = ({ lang }: { lang: keyof typeof words }) => {
	const text = words[lang];
	return (
		<Ui.Shell className="store" dir={lang === "ar" ? "rtl" : "ltr"} lang={lang}>
			<Ui.Sidebar {...text.menu} brand="Forma" defaultCollapsed="auto">
				{text.pages.map((page, index) => (
					<Ui.SidebarLink key={page} active={index === 0} href="#home" icon={icon(symbols[index] ?? "grid")}>
						{page}
					</Ui.SidebarLink>
				))}
			</Ui.Sidebar>
			<main>
				<Ui.Stack>
					<Ui.Cluster justify="between">
						<Ui.Heading level={1}>{text.hello}</Ui.Heading>
						<Ui.Button startIcon={icon("plus")}>{text.create}</Ui.Button>
					</Ui.Cluster>
					<Tiles lang={lang} text={text} />
				</Ui.Stack>
			</main>
		</Ui.Shell>
	);
};
