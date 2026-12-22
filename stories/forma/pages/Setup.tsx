import * as Ui from "../../../src";
import { icon } from "../icons";
import { useCopy } from "../locale";

const steps = [
	["store", "lavender", true],
	["card", "mint", true],
	["truck", "peach", true],
	["package", "blue", true],
	["link", "pink", false],
	["users", "yellow", false],
] as const;

export const Setup = () => {
	const t = useCopy();
	const done = steps.filter(([, , finished]) => finished).length;
	return (
		<Ui.Panel aria-labelledby="setup-title">
			<Ui.PanelHeader>
				<Ui.Heading id="setup-title">{t.setup.title}</Ui.Heading>
				<Ui.Cluster gap="sm">
					<Ui.Text size="md" tone="muted">
						{t.setup.progress(done, steps.length)}
					</Ui.Text>
					<Ui.ProgressCircle aria-label={t.setup.title} max={steps.length} value={done} />
				</Ui.Cluster>
			</Ui.PanelHeader>
			<Ui.List aria-label={t.setup.title} variant="divided">
				{steps.map(([symbol, tone, finished], index) => (
					<Ui.ListItem
						key={symbol}
						description={t.setup.steps[index]?.detail}
						{...(!finished && { href: "#settings" })}
						chevron={!finished}
						media={
							<Ui.IconTile size="sm" tone={tone}>
								{icon(symbol)}
							</Ui.IconTile>
						}
						title={t.setup.steps[index]?.title}
						trailing={
							finished ? (
								<Ui.Badge icon={icon("check")} tone="success">
									{t.setup.done}
								</Ui.Badge>
							) : undefined
						}
					/>
				))}
			</Ui.List>
		</Ui.Panel>
	);
};

export const Shortcuts = () => {
	const t = useCopy();
	return (
		<Ui.Panel aria-labelledby="keys-title" className="desktop">
			<Ui.PanelHeader>
				<Ui.Heading id="keys-title">{t.keys.title}</Ui.Heading>
			</Ui.PanelHeader>
			<Ui.DescriptionList layout="rows">
				{t.keys.list.map(({ action, keys }) => (
					<div key={action}>
						<dt>{action}</dt>
						<dd>
							<Ui.Kbd>
								{keys.map((key, index) => (
									<span key={key}>
										{index > 0 ? " + " : null}
										<Ui.Kbd>{key}</Ui.Kbd>
									</span>
								))}
							</Ui.Kbd>
						</dd>
					</div>
				))}
			</Ui.DescriptionList>
		</Ui.Panel>
	);
};
