import { writeFileSync } from "node:fs";
import { basename, relative } from "node:path";

import { counterpart, type Reference } from "./references.ts";

interface Row {
	label: string;
	files: string[];
}

const text = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

const comparison = ({ files, label }: Row) => {
	const cells = ["rest", "hover", "focus", "both"].map((state) => {
		const path = files.find((file) => file.endsWith(`-${state}.png`));
		if (path === undefined) {
			return "<td>Not captured</td>";
		}
		const url = encodeURIComponent(basename(path));
		return `<td><a href="${url}"><img src="${url}" alt="${state}"></a></td>`;
	});
	return `<tr><th colspan="4" scope="rowgroup">${text(label)}</th></tr><tr>${cells.join("")}</tr>`;
};

export const gallery = (
	folder: string,
	shots: { file: string; states: Row[]; manual: string[]; issues: string[] }[],
) => {
	const rows = shots.filter((shot) => shot.states.length > 0 || shot.issues.length > 0);
	if (rows.length === 0) {
		return;
	}
	const name = basename(folder);
	const content = rows.map(({ file, issues, manual, states }) => {
		const notes = [...issues, ...manual].map((note) => `<li>${text(note.replace(`${folder}/`, ""))}</li>`).join("");
		return `<tbody><tr><th colspan="4"><a href="${file}">${file}</a><ul>${notes}</ul></th></tr>${states.map(comparison).join("")}</tbody>`;
	});
	writeFileSync(
		`${folder}/states.html`,
		`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${name} interaction review</title>
<style>body{font:1rem/1.5 system-ui;margin:1rem;color-scheme:light dark;background:Canvas;color:CanvasText}table{table-layout:fixed;width:100%;min-width:50rem}th{text-align:start;padding:.5rem}thead{position:sticky;top:0;background:Canvas}tbody+tbody th{border-top:1px solid GrayText}td{vertical-align:top}img{display:block;max-width:100%}ul:empty{display:none}</style>
<h1>${name}</h1><p>Open a screenshot to check it at full size. Open the file name for the full page.</p>
<table><thead><tr><th>Rest</th><th>Hover</th><th>Keyboard focus</th><th>Focus and hover</th></tr></thead>${content.join("")}</table></html>`,
	);
};

// Puts each capture beside the nearest Forma screenshot. Both keep one image pixel per CSS pixel.
export const compare = (folder: string, captures: (Pick<Reference, "mode" | "width"> & { file: string })[]) => {
	const name = basename(folder);
	const rows = captures.map((capture) => {
		const own = encodeURIComponent(capture.file);
		const { file } = counterpart(name, capture);
		const forma = encodeURI(relative(folder, `ref/${file}`));
		return `<tr><th colspan="2">${capture.file} beside ${file}</th></tr><tr><td><a href="${own}"><img src="${own}" alt="${name} at ${capture.file}"></a></td><td><a href="${forma}"><img src="${forma}" alt="Forma ${file}"></a></td></tr>`;
	});
	writeFileSync(
		`${folder}/compare.html`,
		`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${name} beside Forma</title>
<style>body{font:1rem/1.5 system-ui;margin:1rem;color-scheme:light dark;background:Canvas;color:CanvasText}div{overflow-x:auto}th{text-align:start;padding:1rem .5rem .5rem}td{vertical-align:top;padding-inline-end:1rem}img{display:block;max-width:none}</style>
<h1>${name} beside Forma</h1><p>Each capture sits next to the nearest Forma screenshot at the same scale. Compare weight, spacing, corners, type and color by eye.</p>
<div><table>${rows.join("")}</table></div></html>`,
	);
};
