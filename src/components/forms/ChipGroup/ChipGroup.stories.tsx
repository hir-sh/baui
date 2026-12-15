import { example, translated } from "@stories/example";

import Chip from "@/components/forms/Chip";

import ChipGroup from "./ChipGroup";

export default { title: "Forms/ChipGroup", component: ChipGroup };

const reasons = {
	en: ["Price too high", "Delivery too slow", "Found it elsewhere", "Ordered by mistake", "Rather not say"],
	ar: ["السعر مرتفع جدًا", "التوصيل بطيء جدًا", "وجدته في مكان آخر", "طلبته بالخطأ", "أفضّل عدم الذكر"],
};

export const Playground = example(
	"ChipGroup",
	{ disabled: false, legend: "Why cancel? Optional, it helps us improve." },
	(props) => (
		<ChipGroup {...props}>
			{(props.lang === "ar" ? reasons.ar : reasons.en).map((reason, index) => (
				<Chip key={reason} defaultChecked={index === 0} name="reason" type="radio" value={String(index)}>
					{reason}
				</Chip>
			))}
		</ChipGroup>
	),
);

export const Translated = translated(Playground, { legend: "لماذا تلغي الطلب؟ اختياري، ويساعدنا على التحسين." });
