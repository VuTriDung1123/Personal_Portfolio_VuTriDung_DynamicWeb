import crypto from "node:crypto";
import readline from "node:readline";

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const derived = crypto.scryptSync(password, salt, 64, {
    N: 16384,
    r: 8,
    p: 1,
  });
  return `scrypt:${salt.toString("hex")}:${derived.toString("hex")}`;
}

function generateSecret() {
  return crypto.randomBytes(32).toString("hex");
}

function printOutput(password) {
  if (!password || password.length < 8) {
    console.error("Password must be at least 8 characters long.");
    process.exit(1);
  }
  console.log("\nAdd these to your .env and Vercel Environment Variables:\n");
  console.log(`ADMIN_PASSWORD_HASH="${hashPassword(password)}"`);
  console.log(`ADMIN_SESSION_SECRET="${generateSecret()}"`);
  console.log("");
}

const argPassword = process.argv[2];
if (argPassword) {
  printOutput(argPassword);
} else {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  rl.question("Enter new admin password (min 8 chars): ", (answer) => {
    rl.close();
    printOutput(answer);
  });
}
