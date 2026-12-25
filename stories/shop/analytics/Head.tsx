import * as Ui from "../../../src";
import { icon, PageHead } from "../parts";
import { iso, useText } from "../text";
import { periodNames } from "../words";

interface HeadProps {
	onChange: (period: Ui.Period) => void;
	period: Ui.Period;
}

/** The title, and the period that the page looks back on. */
export const Head = ({ onChange, period }: HeadProps) => {
	const { locale, of, say } = useText();
	return (
		<PageHead
			actions={
				<Ui.PeriodPicker
					icon={icon("cal")}
					labels={{
						name: say("Period", "الفترة"),
						start: say("From", "من"),
						end: say("To", "إلى"),
						apply: say("Show", "عرض"),
					}}
					lang={locale}
					max={iso(0)}
					min={iso(-364)}
					presets={Object.entries(periodNames).map(([value, name]) => ({ label: of(name), value }))}
					value={period}
					onValueChange={onChange}
				/>
			}
		>
			{say("Analytics", "التحليلات")}
		</PageHead>
	);
};
