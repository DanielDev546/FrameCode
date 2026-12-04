// @ts-nocheck
import { json, error } from "@sveltejs/kit";
import { and, eq } from "drizzle-orm";
import { db } from "$lib/server/db/index.js";
import { projects, projectFiles } from "$lib/server/db/schema.js";
import { initializeWorkspace } from "$lib/server/workspace.js";
import { Sandbox } from "e2b";
import { env } from "$env/dynamic/private";
import { parseFramework } from "$lib/server/frameworks.js";

export async function POST({ params, locals }) {
  if (!locals.user) {
    return json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const project = await initializeWorkspace(params.id, locals.user.id);

    const framework = parseFramework(project.framework);

    if (framework === "unsupported") {
      return json(
        { message: "Could not detect a supported framework for this project" },
        { status: 400 },
      );
    }

    const files = await db
      .select()
      .from(projectFiles)
      .where(
        and(
          eq(projectFiles.projectId, params.id),
          eq(projectFiles.type, "file"),
        ),
      );

    const apiKey = env.E2B_API_KEY;

    if (!apiKey) {
      throw new Error("E2B_API_KEY is missing from server environment");
    }

    const sandbox = await Sandbox.create({
      apiKey,
      timeoutMs: 900_000,
    });

    const projectDir = "/home/user/project";
    await sandbox.commands.run(`mkdir -p ${projectDir}`);

    for (const file of files) {
      await sandbox.files.write(
        `${projectDir}/${file.path}`,
        file.content ?? "",
      );
    }
    await sandbox.files.write(
      `${projectDir}/vite.framecode.config.mjs`,
      `import { mergeConfig, defineConfig } from 'vite'
import userConfig from './vite.config.js'

export default defineConfig(async (env) => {
  const base = typeof userConfig === 'function' ? await userConfig(env) : await userConfig
  return mergeConfig(base, { server: { allowedHosts: ['.e2b.app'] } })
})
`,
    );

    console.log("[RUN] Installing packages...");
    await sandbox.commands.run("npm install", {
      cwd: projectDir,
      timeoutMs: 0,
    });
    console.log("[RUN] Install complete");

    console.log("[RUN] Starting dev server...");
    await sandbox.commands.run(
      "npm run dev -- --host --config vite.framecode.config.mjs",
      { cwd: projectDir, background: true, timeoutMs: 0 },
    );

    await new Promise((r) => setTimeout(r, 5000));

    const previewUrl = `https://${sandbox.getHost(5173)}`;
    console.log("[RUN] Preview URL:", previewUrl);

    return json({
      project,
      fileCount: files.length,
      paths: files.map((f) => f.path),
      previewUrl,
    });
  } catch (err) {
    console.error("[RUN]", err);
    if (typeof err === "object" && err !== null && "status" in err) throw err;
    return json(
      {
        message: "Failed to run project",
        error: err instanceof Error ? err.message : String(err),
      },
      { status: 500 },
    );
  }
}
