import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { formatIndex, recipeNames } from "./kit.js";

const skillTargets = [".claude/skills/baui", ".agents/skills/baui"];

const managedBlock = (name) =>
	[
		`<!-- ${name} start -->`,
		`## UI with ${name}`,
		"",
		`Build every screen with ${name} (BAUI) in its Forma style. Before writing or reviewing UI, load the \`baui\` skill (\`.agents/skills/baui/SKILL.md\`, also in \`.claude/skills\`). List components with \`npx --no-install baui-catalog index\`, read one with \`npx --no-install baui-catalog show Name\` and start pages from \`npx --no-install baui-catalog recipe ${recipeNames.join("|")}\`. Compose components instead of writing layout CSS or colors. Before you finish, run \`npx --no-install baui-catalog check\` and fix what it lists.`,
		`<!-- ${name} end -->`,
	].join("\n");

// Replace the marked block in place, or append it. Text outside the markers stays as it was.
const upsertBlock = (text, block, name) => {
	const start = `<!-- ${name} start -->`;
	const end = `<!-- ${name} end -->`;
	const from = text.indexOf(start);
	const to = text.indexOf(end, from);
	if (from >= 0 && to > from) {
		return `${text.slice(0, from)}${block}${text.slice(to + end.length)}`;
	}
	if (text.trim() === "") {
		return `${block}\n`;
	}
	return `${text.trimEnd()}\n\n${block}\n`;
};

const copySkill = (kit, target) => {
	rmSync(target, { recursive: true, force: true });
	mkdirSync(target, { recursive: true });
	cpSync(kit.skill, target, { recursive: true });
	writeFileSync(join(target, "references", "components.md"), formatIndex(kit));
};

const writeBlock = (path, kit) => {
	const text = existsSync(path) ? readFileSync(path, "utf8") : "";
	writeFileSync(path, upsertBlock(text, managedBlock(kit.name), kit.name));
};

// Copy the skill where Claude Code, Codex, Cursor, Copilot and other agents look, and point to it from AGENTS.md.
export const init = (kit, project, { instructions = true } = {}) => {
	const written = [];
	for (const target of skillTargets) {
		copySkill(kit, join(project, target));
		written.push(`${target}/`);
	}
	if (instructions) {
		const files = ["AGENTS.md", ...(existsSync(join(project, "CLAUDE.md")) ? ["CLAUDE.md"] : [])];
		for (const file of files) {
			writeBlock(join(project, file), kit);
			written.push(file);
		}
	}
	return written;
};
