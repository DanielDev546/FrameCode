// @ts-nocheck
import { json, error } from "@sveltejs/kit";
import { and, eq } from "drizzle-orm";
import { db } from "$lib/server/db/index.js";
import { projects, projectFiles } from "$lib/server/db/schema.js";
import { initializeWorkspace } from "$lib/server/workspace.js";

export async function POST({ params, locals }) {
  if (!locals.user) {
    return json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const project =
      await initializeWorkspace(/* what two args does this take? */);

    const files = await db
      .select()
      .from(projectFiles)
      .where(
        and(
          eq(/* which column, set to what? */),
          eq(/* which column, set to what? */),
        ),
      );

    return json({ project, fileCount: files.length });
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
