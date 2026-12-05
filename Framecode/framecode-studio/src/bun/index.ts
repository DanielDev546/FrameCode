import {
  BrowserWindow,
  BrowserView,
  ApplicationMenu,
  Utils,
  type RPCSchema,
} from "electrobun/main";

import { spawn, type Subprocess } from "bun";

const isDev = process.env.NODE_ENV !== "production";

const SVELTEKIT_URL = "http://127.0.0.1:5173";

let mainWindow: BrowserWindow | null = null;
let svelteProcess: Subprocess | null = null;

type FolderPickerRPC = {
  bun: RPCSchema<{
    requests: {
      openFolderPicker: {
        params: {};
        response: string | null;
      };
    };
    messages: {};
  }>;

  webview: RPCSchema<{
    requests: {};
    messages: {};
  }>;
};

const mainRPC = BrowserView.defineRPC<FolderPickerRPC>({
  handlers: {
    requests: {
      openFolderPicker: async () => {
        const folders = await Utils.openFileDialog({
          canChooseFiles: false,
          canChooseDirectory: true,
          allowsMultipleSelection: false,
        });

        return folders[0] ?? null;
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
    url: isDev ? SVELTEKIT_URL : "views://mainview/index.html",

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
