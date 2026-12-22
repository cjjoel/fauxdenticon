import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";

const port = 3200;
const traces = "bombadil/traces";
const trace = `${traces}/${new Date().toISOString().replaceAll(":", "-")}.bin`;
const extraArgs = process.argv.slice(2);
const runArgs = extraArgs.length
  ? extraArgs
  : ["--time-limit=1m", "--exit-on-violation"];

mkdirSync(traces, { recursive: true });

const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "--port", `${port}`],
  { stdio: ["ignore", "pipe", "inherit"] },
);

try {
  await new Promise((resolve, reject) => {
    server.stdout.on("data", (chunk) => {
      if (chunk.includes("Ready")) resolve();
    });
    server.once("exit", () => reject(new Error("The app did not start.")));
  });

  const bombadil = spawn(
    "node_modules/.bin/bombadil",
    [
      "browser",
      "test",
      "--headless",
      `--output-path=${trace}`,
      ...runArgs,
      `http://localhost:${port}`,
      "bombadil/specification.ts",
    ],
    {
      stdio: "inherit",
      env: { ...process.env, CHROME: chromium.executablePath() },
    },
  );
  const [code] = await once(bombadil, "exit");
  process.exitCode = code ?? 1;
} finally {
  server.kill();
}
