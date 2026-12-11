#!/usr/bin/env node

import { execSync } from "child_process";
import { loadEnvFile } from "../src/server/load-env.js";

loadEnvFile();

const args = process.argv.slice(2);
const command = args[0];
const subcommand = args[1];

function runCommand(cmd) {
  console.log(`▶️  ${cmd}`);
  execSync(cmd, { stdio: "inherit" });
}

async function runSetupRequirements() {
  try {
    execSync("cargo --version", { stdio: "ignore" });
    console.log("✅ cargo found");
  } catch {
    console.log("🚀 Installing Rust (cargo) via rustup...");
    runCommand("curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y");
    runCommand("source $HOME/.cargo/env");
  }

  try {
    execSync("wasm-pack --version", { stdio: "ignore" });
    console.log("✅ wasm-pack found");
  } catch {
    console.log("📦 Installing wasm-pack...");
    runCommand("$HOME/.cargo/bin/cargo install wasm-pack");
  }

  console.log("⚙️ Building project...");
  runCommand("cargo build --release && wasm-pack build --target web");
}

async function runMigrate() {
  const { migrateStatus, migrateUp } = await import("../src/server/db/migrate.js");

  if (subcommand === "status") {
    const rows = await migrateStatus();
    if (rows.length === 0) {
      console.log("No migration files found.");
      return;
    }

    for (const row of rows) {
      console.log(`${row.applied ? "✅" : "⏳"} ${row.name}`);
    }
    return;
  }

  if (subcommand === "up" || !subcommand) {
    await migrateUp();
    return;
  }

  throw new Error(`Unknown migrate subcommand: ${subcommand}`);
}

async function runSeed() {
  const { seedFromAppDir } = await import("../src/server/db/seed.js");
  await seedFromAppDir();
}

function printHelp() {
  console.log(`
Weavo CLI ⚡️

Usage:
  weavo setup-requirements   Install Rust & Wasm deps
  weavo dev                  Start dev server
  weavo build                Build for production
  weavo migrate up           Apply pending SQL migrations
  weavo migrate status       Show migration status
  weavo seed                 Upsert src/app/ into PostgreSQL
  weavo help                 Show help
`);
}

async function main() {
  switch (command) {
    case "setup-requirements":
      await runSetupRequirements();
      break;

    case "dev":
      console.log("🚀 Starting Weavo dev server...");
      execSync("pnpm dev", { stdio: "inherit" });
      break;

    case "build":
      console.log("📦 Building Weavo app...");
      execSync("vite build", { stdio: "inherit" });
      break;

    case "migrate":
      await runMigrate();
      break;

    case "seed":
      await runSeed();
      break;

    case "help":
    case undefined:
      printHelp();
      break;

    default:
      console.log(`Unknown command: ${command}`);
      printHelp();
      process.exit(1);
  }
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
