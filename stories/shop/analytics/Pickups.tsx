import * as Ui from "../../../src";
import { pickups } from "../data/shipping";
import { Card } from "../parts";
import { useText } from "../text";

/** Whether the courier came on time on each workday of the last weeks. */
export const Pickups = () => {
	const { day, percent, plural, say } = useText();
	const days = pickups(-120);
	const late = days.filter(({ minutes }) => minutes !== 0);
	const [share, since] = [percent(1 - late.length / days.length), day(days[0]?.day ?? 0)];
	return (
		<Card id="pickups" title={say("Courier", "المندوب")}>
			<Ui.StatusHistory
				data={days.map(({ day: at, minutes }) => {
					const label = day(at);
					if (minutes === undefined) {
						return { label, note: say("Did not come", "لم يأتِ"), tone: "error" };
					}
					return minutes > 0
						? {
								label,
								note: plural(
									minutes,
									{ other: "# minutes late" },
									{ few: "تأخر # دقائق", many: "تأخر # دقيقة", other: "تأخر # دقيقة" },
								),
								tone: "warning",
							}
						: { label };
				})}
				detailsLabel={plural(
					late.length,
					{ one: "Show one late pickup", other: "Show # late pickups" },
					{
						one: "عرض موعد متأخر واحد",
						two: "عرض موعدين متأخرين",
						few: "عرض # مواعيد متأخرة",
						many: "عرض # موعدًا متأخرًا",
						other: "عرض # موعد متأخر",
					},
				)}
				fineLabel={say("On time", "في الموعد")}
				label={say("Pickups at 16:00", "الاستلام الساعة ١٦:٠٠")}
				summary={say(`${share} on time since ${since}`, `${share} في الموعد منذ ${since}`)}
			/>
		</Card>
	);
};
