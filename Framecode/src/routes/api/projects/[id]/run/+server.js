// @ts-nocheck
import { json, error } from "@sveltejs/kit";
import { and, eq } from "drizzle-orm";
import { db } from "$lib/server/db/index.js";
import { projects, projectFiles } from "$lib/server/db/schema.js";
import { initializeWorkspace } from "$lib/server/workspace.js";
import { Sandbox } from "e2b";
import { env } from "$env/dynamic/private";

export async function POST({ params, locals }) {
  if (!locals.user) {
    return json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const project = await initializeWorkspace(params.id, locals.user.id);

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

    const check = await sandbox.commands.run(`find ${projectDir} -type f`, {
      cwd: projectDir,
    });
    console.log("[SANDBOX FILES]", check.stdout);

    return json({
      project,
      fileCount: files.length,
      paths: files.map((f) => f.path),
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
