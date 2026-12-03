// @ts-nocheck
export function parseFramework(value = "") {
  const framework = String(value).toLowerCase();

  if (framework.includes("svelte")) return "svelte";
  if (framework.includes("react")) return "react";
  if (framework.includes("vue")) return "vue";
  if (framework.includes("elysia")) return "elysia";
  if (framework.includes("html") || framework.includes("css")) return "html";

  return "unsupported";
}

console.log(parseFramework("JS · React"));
console.log(parseFramework("TypeScript · Svelte"));
console.log(parseFramework("JS · None"));
console.log(parseFramework(null));
