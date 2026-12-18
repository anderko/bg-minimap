import { bindings, defineConfig } from "cf/config";

// One Worker serves the built frontend and the API.

// Placeholder used for local development. Before the first deploy, create the database with
// `cf d1 create --name bulgaria-3d` and put the id it prints here (and in package.json's db scripts).
const D1_ID = "00000000-0000-4000-8000-000000000000";
export default defineConfig({
	worker: {
		name: "bulgaria-3d",
		compatibilityDate: "2026-12-01",
		entrypoint: "worker/index.ts",
		observability: { enabled: true },
		assets: {
			notFoundHandling: "single-page-application",
			// Everything else is a static file and never reaches the Worker.
			runWorkerFirst: ["/api/*", "/tiles/*"],
		},
		env: {
			// Where detail tiles come from until they are in R2 (see worker/index.ts).
			TILE_ORIGIN: bindings.text("https://anderko.github.io/bg-minimap"),
			// Schema: migrations/*.sql, applied with `npm run db:local` / `npm run db:remote`.
			DB: bindings.d1({ name: "bulgaria-3d", id: D1_ID }),
			FILES: bindings.r2({ name: "bulgaria-3d-files" }),
			// Lets a teacher or editor save text corrections through the API. Local value: .dev.vars
			ADMIN_TOKEN: bindings.secret(),
		},
	},
});
