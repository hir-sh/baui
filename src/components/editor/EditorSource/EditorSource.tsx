import type { ReactElement } from "react";

import { htmlPieces } from "@/shared/editor/html";

interface EditorSourceProps {
	describedBy: string | undefined;
	label: string;
	value: string;
	onChange: (value: string) => void;
}

/** The HTML of the text. A field can't color its words, so the same text stands behind it in color. */
const EditorSource = ({ describedBy, label, onChange, value }: EditorSourceProps): ReactElement => (
	<div className="baui-editor-source">
		<pre aria-hidden="true" translate="no">
			{htmlPieces(value).map(({ text, tone }, place) => (
				// Pieces have no identity besides their place in the text.
				<span key={`${String(place)}-${text}`} data-tone={tone}>
					{text}
				</span>
			))}
			{"\n"}
		</pre>
		<textarea
			aria-describedby={describedBy}
			aria-label={label}
			autoCapitalize="off"
			autoComplete="off"
			spellCheck={false}
			value={value}
			onChange={({ currentTarget }) => {
				onChange(currentTarget.value);
			}}
		/>
	</div>
);

export default EditorSource;
