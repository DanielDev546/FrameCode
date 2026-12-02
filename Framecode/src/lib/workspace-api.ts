type EntryType = "file" | "folder";

async function request(url: string, options: RequestInit = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers as Record<string, string> | undefined),
    },
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      result.message ?? result.error ?? "Workspace request failed",
    );
  }

  return result;
}

export const workspaceAPI = {
  list(projectId: string) {
    return request(
      `/api/workspace/files?projectId=${encodeURIComponent(projectId)}`,
    );
  },

  read(projectId: string, path: string) {
    return request(
      `/api/workspace/file?projectId=${encodeURIComponent(projectId)}&path=${encodeURIComponent(path)}`,
    );
  },

  create(
    projectId: string,
    path: string,
    type: EntryType = "file",
    content: string = "",
  ) {
    return request("/api/workspace/files", {
      method: "POST",
      body: JSON.stringify({ projectId, path, type, content }),
    });
  },

  createFolder(projectId: string, path: string) {
    return request("/api/workspace/folder", {
      method: "POST",
      body: JSON.stringify({ projectId, path }),
    });
  },

  save(projectId: string, path: string, content: string) {
    return request("/api/workspace/file", {
      method: "PUT",
      body: JSON.stringify({ projectId, path, content }),
    });
  },

  rename(projectId: string, path: string, newPath: string) {
    return request("/api/workspace/rename", {
      method: "POST",
      body: JSON.stringify({ projectId, path, newPath }),
    });
  },

  delete(projectId: string, path: string) {
    return request("/api/workspace/delete", {
      method: "DELETE",
      body: JSON.stringify({ projectId, path }),
    });
  },
};
