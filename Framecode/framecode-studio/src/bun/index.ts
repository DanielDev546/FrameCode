import {
  BrowserWindow,
  BrowserView,
  ApplicationMenu,
  Utils,
  type RPCSchema,
} from "electrobun/main";

import { spawn, type Subprocess } from "bun";
import {
  readdir,
  readFile,
  writeFile,
  realpath,
  lstat,
} from "node:fs/promises";
import path from "node:path";

const isDev = process.env.NODE_ENV !== "production";
const SVELTEKIT_URL = "http://127.0.0.1:5173";
const DESKTOP_WELCOME_URL = `${SVELTEKIT_URL}/desktop/welcome`;
const MAX_FILE_SIZE = 2 * 1024 * 1024;

const IGNORED_DIRECTORIES = new Set([
  "node_modules",
  ".git",
  ".svelte-kit",
  "dist",
  "build",
]);

let mainWindow: BrowserWindow | null = null;
let svelteProcess: Subprocess | null = null;
let activeWorkspaceRoot: string | null = null;

type WorkspaceEntry = {
  name: string;
  relativePath: string;
  type: "file" | "directory";
  size: number;
  modifiedAt: number;
};

type FolderPickerRPC = {
  bun: RPCSchema<{
    requests: {
      openFolderPicker: {
        params: {};
        response: string | null;
      };

      readDirectory: {
        params: { relativePath?: string };
        response: WorkspaceEntry[];
      };

      readFile: {
        params: { relativePath: string };
        response: string;
      };

      writeFile: {
        params: {
          relativePath: string;
          content: string;
        };
        response: boolean;
      };
    };
    messages: {};
  }>;

  webview: RPCSchema<{
    requests: {};
    messages: {};
  }>;
};

function assertInsideWorkspace(targetPath: string) {
  if (!activeWorkspaceRoot) {
    throw new Error("No workspace is currently open.");
  }

  const relative = path.relative(activeWorkspaceRoot, targetPath);

  if (
    relative === ".." ||
    relative.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relative)
  ) {
    throw new Error("Access outside the active workspace is not allowed.");
  }
}

async function resolveWorkspacePath(relativePath = "") {
  if (!activeWorkspaceRoot) {
    throw new Error("Open a project folder first.");
  }

  if (path.isAbsolute(relativePath) || relativePath.includes("\0")) {
    throw new Error("Invalid workspace path.");
  }

  const targetPath = path.resolve(activeWorkspaceRoot, relativePath);

  assertInsideWorkspace(targetPath);

  const resolvedPath = await realpath(targetPath);

  assertInsideWorkspace(resolvedPath);

  return resolvedPath;
}

const mainRPC = BrowserView.defineRPC<FolderPickerRPC>({
  handlers: {
    requests: {
      openFolderPicker: async () => {
        const folders = await Utils.openFileDialog({
          canChooseFiles: false,
          canChooseDirectory: true,
          allowsMultipleSelection: false,
        });

        const selectedFolder = folders[0];

        if (!selectedFolder) return null;

        const resolvedFolder = await realpath(selectedFolder);
        const metadata = await lstat(resolvedFolder);

        if (!metadata.isDirectory()) {
          throw new Error("Selected workspace is not a directory.");
        }

        activeWorkspaceRoot = resolvedFolder;

        console.log("Workspace opened:", activeWorkspaceRoot);

        return activeWorkspaceRoot;
      },

      readDirectory: async ({ relativePath = "" }) => {
        const directoryPath = await resolveWorkspacePath(relativePath);

        const directoryMetadata = await lstat(directoryPath);

        if (!directoryMetadata.isDirectory()) {
          throw new Error("Selected path is not a directory.");
        }

        const entries = await readdir(directoryPath, {
          withFileTypes: true,
        });

        const result: WorkspaceEntry[] = [];

        for (const entry of entries) {
          if (entry.isSymbolicLink()) continue;

          if (entry.isDirectory() && IGNORED_DIRECTORIES.has(entry.name)) {
            continue;
          }

          if (!entry.isDirectory() && !entry.isFile()) {
            continue;
          }

          const entryPath = path.join(directoryPath, entry.name);
          const metadata = await lstat(entryPath);

          if (metadata.isSymbolicLink()) continue;

          result.push({
            name: entry.name,
            relativePath: path.relative(activeWorkspaceRoot!, entryPath),
            type: entry.isDirectory() ? "directory" : "file",
            size: metadata.size,
            modifiedAt: metadata.mtimeMs,
          });
        }

        return result.sort((a, b) => {
          if (a.type !== b.type) {
            return a.type === "directory" ? -1 : 1;
          }

          return a.name.localeCompare(b.name);
        });
      },

      readFile: async ({ relativePath }) => {
        const filePath = await resolveWorkspacePath(relativePath);

        const metadata = await lstat(filePath);

        if (!metadata.isFile()) {
          throw new Error("The selected path is not a file.");
        }

        if (metadata.size > MAX_FILE_SIZE) {
          throw new Error("File exceeds the 2 MB editor limit.");
        }

        return readFile(filePath, "utf8");
      },

      writeFile: async ({ relativePath, content }) => {
        const filePath = await resolveWorkspacePath(relativePath);

        const metadata = await lstat(filePath);

        if (!metadata.isFile()) {
          throw new Error("The selected path is not a file.");
        }

        if (Buffer.byteLength(content, "utf8") > MAX_FILE_SIZE) {
          throw new Error("File exceeds the 2 MB editor limit.");
        }

        await writeFile(filePath, content, "utf8");

        return true;
      },
    },

    messages: {},
  },
});

async function startSvelteKit() {
  if (!isDev) return;

  svelteProcess = spawn({
    cmd: ["bun", "run", "dev", "--", "--host", "127.0.0.1", "--port", "5173"],
    cwd: "..",
    stdout: "inherit",
    stderr: "inherit",
    stdin: "inherit",
  });

  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      const response = await fetch(SVELTEKIT_URL);

      if (response.ok) {
        console.log("FrameCode server is ready.");
        return;
      }
    } catch {
      // Server is still starting.
    }

    await Bun.sleep(1000);
  }

  throw new Error("FrameCode server failed to start.");
}

async function createWindow() {
  ApplicationMenu.setApplicationMenu([
    {
      label: "FrameCode",
      submenu: [{ label: "Quit", role: "quit" }],
    },
    {
      label: "Edit",
      submenu: [
        { label: "Undo", role: "undo" },
        { label: "Redo", role: "redo" },
        { type: "separator" },
        { label: "Cut", role: "cut" },
        { label: "Copy", role: "copy" },
        { label: "Paste", role: "paste" },
        { label: "Select All", role: "selectAll" },
      ],
    },
  ]);

  mainWindow = new BrowserWindow({
    title: "FrameCode",
    url: isDev ? DESKTOP_WELCOME_URL : "views://mainview/index.html",
    rpc: mainRPC,

    frame: {
      width: 1440,
      height: 900,
      x: 100,
      y: 60,
    },
  });
}

async function shutdown() {
  if (svelteProcess) {
    svelteProcess.kill();
    svelteProcess = null;
  }
}

process.on("exit", shutdown);
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

await startSvelteKit();
await createWindow();
