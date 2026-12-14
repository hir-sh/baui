export default {
	extends: ["@commitlint/config-conventional"],
	defaultIgnores: false,
	parserPreset: {
		parserOpts: {
			headerPattern: /^([a-z]+)(?:\(([a-z0-9][a-z0-9-]*)\))?!?: (\S.*)$/u,
			headerCorrespondence: ["type", "scope", "subject"],
			noteKeywords: ["BREAKING CHANGE", "BREAKING-CHANGE"],
		},
	},
	plugins: [
		{
			rules: {
				"breaking-footer": ({ header, raw }) => {
					const notes = raw.split("\n").filter((line) => /^breaking[ -]change:/iu.test(line));
					return [
						notes.length === 0 ||
							(/^[^:]+!:/u.test(header) && notes.every((line) => /^BREAKING[ -]CHANGE: \S/u.test(line))),
						"Use type!: Description and an uppercase BREAKING CHANGE: migration note",
					];
				},
			},
		},
	],
	rules: {
		"breaking-footer": [2, "always"],
		"header-max-length": [2, "always", 72],
		"subject-case": [2, "always", "sentence-case"],
		"body-leading-blank": [2, "always"],
		"body-max-line-length": [2, "always", 72],
		"footer-leading-blank": [2, "always"],
	},
};
