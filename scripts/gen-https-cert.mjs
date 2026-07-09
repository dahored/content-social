#!/usr/bin/env node
// Generates a locally-trusted HTTPS cert (via mkcert) covering localhost, 127.0.0.1,
// and every active LAN IP on this machine — so navigator.clipboard (and other secure-context-
// only APIs) work when testing the app from another device on the network, not just localhost.
// Machines with more than one active network interface (Wi-Fi + a USB-Ethernet dongle, a VPN,
// etc.) can have several LAN IPs at once — the cert needs all of them, since a phone might
// reach whichever one the router happens to route through.
//
// Opt-in: the dev Docker container only switches to HTTPS if ./certs/cert.pem + key.pem
// exist (see docker/dev-start.sh). Running the app without this script keeps working over
// plain HTTP exactly as before.

import { existsSync, mkdirSync } from "node:fs";
import { execSync } from "node:child_process";
import { platform, networkInterfaces } from "node:os";

function tryExec(cmd) {
  try {
    return execSync(cmd, { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return null;
  }
}

/** Every non-internal IPv4 address across all active interfaces (Wi-Fi, Ethernet dongles, etc). */
function detectLanIps() {
  const ips = [];
  for (const addrs of Object.values(networkInterfaces())) {
    for (const addr of addrs ?? []) {
      if (addr.family === "IPv4" && !addr.internal) ips.push(addr.address);
    }
  }
  return [...new Set(ips)];
}

const mkcertPath = tryExec(platform() === "win32" ? "where mkcert" : "command -v mkcert");
if (!mkcertPath) {
  console.log("mkcert not found. Install it first:\n");
  console.log("  brew install mkcert     # macOS");
  console.log("  mkcert -install         # installs the local CA into your system/browser trust store\n");
  console.log("Then re-run: npm run gen-cert");
  process.exit(1);
}

const lanIps = detectLanIps();
const extraArgs = process.argv.slice(2); // optional manual IP/hostname overrides
const hosts = [...new Set(["localhost", "127.0.0.1", ...lanIps, ...extraArgs])];

mkdirSync("certs", { recursive: true });

console.log(`Generating cert for: ${hosts.join(", ")}`);
execSync(
  `mkcert -key-file certs/key.pem -cert-file certs/cert.pem ${hosts.join(" ")}`,
  { stdio: "inherit" }
);

console.log("\nDone — certs written to ./certs/ (gitignored).");
console.log("Restart the dev server with `docker compose up -d` (not `restart` — it won't");
console.log("pick up a command/volume change on an already-created container) to enable HTTPS.");
if (lanIps.length === 0) {
  console.log("\nCouldn't auto-detect a LAN IP. Re-run with it manually, e.g.:");
  console.log("  node scripts/gen-https-cert.mjs 192.168.1.64");
}
console.log("\nTo trust this on a phone: copy the mkcert root CA from `mkcert -CAROOT`,");
console.log("send it to the device (AirDrop/email), and install + trust it in Settings.");
if (existsSync("certs/cert.pem") && lanIps.length > 0) {
  console.log(`\nOnce HTTPS is running, open: https://${lanIps[0]}:40001`);
}
