import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";

// Pinned so every run starts from the same consumer app. React matches the library's dev dependency.
export const skeleton = {
	name: "store-admin",
	private: true,
	type: "module",
	scripts: { dev: "vite", build: "tsc --noEmit && vite build", preview: "vite preview" },
	dependencies: { react: "19.3.1", "react-dom": "19.3.1" },
	devDependencies: {
		"@types/react": "19.3.3",
		"@types/react-dom": "19.3.0",
		"@vitejs/plugin-react": "6.3.1",
		typescript: "6.0.3",
		vite: "8.4.3",
	},
};

const files = {
	"index.html": `<!doctype html>
<html lang="en">
	<head>
		<meta charset="UTF-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1.0" />
		<title>Store admin</title>
	</head>
	<body>
		<div id="root"></div>
		<script type="module" src="/src/main.tsx"></script>
	</body>
</html>
`,
	// Lightning CSS turns light-dark() into a fallback that breaks BAUI's colors at the default target.
	// The workaround applies to every condition so runs compare guidance, not this build bug.
	"vite.config.ts": `import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
	plugins: [react()],
	build: { cssTarget: ["chrome123", "edge123", "firefox120", "safari17.5"] },
});
`,
	"tsconfig.json": `${JSON.stringify(
		{
			compilerOptions: {
				target: "ES2022",
				lib: ["ES2022", "DOM", "DOM.Iterable"],
				module: "ESNext",
				moduleResolution: "Bundler",
				jsx: "react-jsx",
				strict: true,
				noEmit: true,
				skipLibCheck: true,
				types: ["vite/client"],
			},
			include: ["src"],
		},
		null,
		"\t",
	)}\n`,
	"src/main.tsx": `import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "./App";

const root = document.getElementById("root");
if (root) {
	createRoot(root).render(
		<StrictMode>
			<App />
		</StrictMode>,
	);
}
`,
	"src/App.tsx": `const App = () => <h1>Store admin</h1>;

export default App;
`,
};

// Vite's in-process preview sets NODE_ENV=production. Child installs and agents must not inherit it.
export const childEnv = () => Object.fromEntries(Object.entries(process.env).filter(([key]) => key !== "NODE_ENV"));

// Agents read upward from their working directory, so the app must not sit inside this repository.
const outsideRepository = (directory: string, repository = process.cwd()) => {
	const path = relative(resolve(repository), resolve(directory));
	return path.startsWith("..") || resolve(path) === path;
};

const packageName = (tarball: string) => {
	const manifest: unknown = JSON.parse(
		execFileSync("tar", ["-xzOf", tarball, "package/package.json"], { encoding: "utf8" }),
	);
	const name: unknown = typeof manifest === "object" && manifest !== null ? Reflect.get(manifest, "name") : undefined;
	if (typeof name !== "string") {
		throw new Error(`No package name in ${tarball}`);
	}
	return name;
};

export const createApp = (directory: string, tarball: string, setup: readonly string[]) => {
	if (!outsideRepository(directory)) {
		throw new Error(`Create the eval app outside the repository: ${directory}`);
	}
	rmSync(directory, { recursive: true, force: true });
	mkdirSync(join(directory, "src"), { recursive: true });
	const archive = resolve(tarball);
	const manifest = {
		...skeleton,
		dependencies: { ...skeleton.dependencies, [packageName(archive)]: `file:${archive}` },
	};
	writeFileSync(join(directory, "package.json"), `${JSON.stringify(manifest, null, "\t")}\n`);
	for (const [name, content] of Object.entries(files)) {
		writeFileSync(join(directory, name), content);
	}
	execFileSync("npm", ["install", "--no-audit", "--no-fund", "--loglevel=error"], {
		cwd: directory,
		env: childEnv(),
		stdio: "pipe",
	});
	for (const bin of ["tsc", "vite", "baui-catalog"]) {
		if (!existsSync(join(directory, "node_modules", ".bin", bin))) {
			throw new Error(`Install left out ${bin} in ${directory}`);
		}
	}
	for (const command of setup) {
		execFileSync("sh", ["-c", command], { cwd: directory, env: childEnv(), stdio: "pipe" });
	}
};
