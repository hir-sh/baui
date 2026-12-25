import { example, translated } from "@stories/example";
import { uptime } from "@stories/uptime";

import Panel from "@/components/layout/Panel";

import StatusHistory from "./StatusHistory";

export default { title: "Charts/StatusHistory", component: StatusHistory };

export const Playground = example(
	"StatusHistory",
	{
		data: uptime("en-US", ["Down for 12 minutes", "Slow for an hour", "Planned update at 3 AM", "Not checked"]),
		detailsLabel: "Show 4 days with a note",
		fineLabel: "No problems",
		label: "Website",
		summary: "99.8% in 90 days",
	},
	(props) => (
		<Panel>
			<StatusHistory {...props} />
		</Panel>
	),
);

export const Translated = translated(Playground, {
	data: uptime("ar-EG", ["توقف ١٢ دقيقة", "بطء لمدة ساعة", "تحديث مخطط له الساعة ٣ صباحًا", "لم يُفحص"]),
	detailsLabel: "عرض ٤ أيام عليها ملاحظة",
	fineLabel: "لا مشكلات",
	label: "الموقع",
	summary: "٩٩٫٨٪ خلال ٩٠ يومًا",
});

/** The results of a few steps, and one of ninety days under it. Marks keep their size, so both read alike. */
export const Several = {
	render: () => (
		<Panel>
			<div style={{ display: "grid", gap: "2rem" }}>
				<StatusHistory
					data={Array.from({ length: 12 }, (_, index) => {
						const label = `Run ${String(index + 1)}`;
						return index === 8 ? { label, note: "2 tests failed", tone: "error" as const } : { label };
					})}
					fineLabel="Passed"
					label="Nightly tests"
					summary="11 of 12 passed"
				/>
				<StatusHistory {...Playground.args} detailsLabel={undefined} label="Checkout" />
			</div>
		</Panel>
	),
};

/** On a tint the marks keep their colors, which mean something. On the accent they get lighter and keep their hue. */
export const Surfaces = {
	render: () => (
		<div style={{ display: "grid", gap: "1rem" }}>
			<StatusHistory {...Playground.args} detailsLabel={undefined} />
			{(["mint", "peach"] as const).map((tone) => (
				<Panel key={tone} tone={tone}>
					<StatusHistory {...Playground.args} detailsLabel={undefined} />
				</Panel>
			))}
			<Panel variant="hero">
				<StatusHistory {...Playground.args} />
			</Panel>
		</div>
	),
};
