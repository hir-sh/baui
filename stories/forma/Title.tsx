import * as Ui from "../../src";
import { periods } from "./chart";
import type { Page } from "./data";
import { icon } from "./icons";
import { useCopy } from "./locale";

/** The page's name, with the reporting period on the pages that report on it. */
export const Title = ({ page }: { page: Page }) => {
	const t = useCopy();
	const ranges = periods(t);
	return (
		<Ui.Cluster className="store-title" justify="between">
			<Ui.Heading level={1}>
				{page === "overview" ? (
					<>
						<span className="desktop">{t.title.overview}</span>
						<span className="phone">{t.nav.overview}</span>
					</>
				) : (
					t.nav[page]
				)}
			</Ui.Heading>
			<Ui.Cluster className="store-range">
				<Ui.Select aria-label={t.title.period} icon={icon("cal")} name="period" variant="period">
					<option value="fortnight">{ranges.fortnight.range}</option>
					<option value="week">{ranges.week.range}</option>
				</Ui.Select>
				{Object.entries(ranges).map(([key, { href }]) => (
					<Ui.Link
						key={key}
						aria-label={t.title.exportLabel}
						className={`export ${key}`}
						download={`revenue-${key}.csv`}
						href={href}
						variant="primary"
					>
						{icon("download")}
						<span className="desktop">{t.title.export}</span>
					</Ui.Link>
				))}
			</Ui.Cluster>
		</Ui.Cluster>
	);
};
