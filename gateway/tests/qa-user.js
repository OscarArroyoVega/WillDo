// QA helper: makes and removes a throwaway second user without sending email.
//
//   node tests/qa-user.js create <file>   create the user, save its login to <file>
//   node tests/qa-user.js delete <file>   delete that user (their jobs go with them)
//   node tests/qa-user.js delete-email <qa-...@jobbook-demo.com>   delete a QA user by address
//   node tests/qa-user.js sweep           delete demo-user jobs whose title starts "QA check"
//   node tests/qa-user.js list            show the titles of every job, per user
//
// Uses the secret key from gateway/.env. It never prints keys.

require("../env").loadEnv(["SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SECRET_KEY"]);

const crypto = require("crypto");
const fs = require("fs");
const { getAdminClient } = require("../supabase");

const DEMO_EMAIL = "demo@jobbook-demo.com";
const QA_TITLE_PREFIX = "QA check";

function unwrap({ data, error }) {
  if (error) throw new Error(error.message);
  return data;
}

async function createQaUser(admin) {
  const email = `qa-${Date.now()}@jobbook-demo.com`;
  const password = `Qa-${crypto.randomBytes(12).toString("base64url")}-7x`;
  const { user } = unwrap(
    await admin.auth.admin.createUser({ email, password, email_confirm: true })
  );
  return { id: user.id, email, password };
}

async function deleteQaUser(admin, id) {
  unwrap(await admin.auth.admin.deleteUser(id));
}

async function listAllUsers(admin) {
  const all = [];
  for (let page = 1; ; page += 1) {
    const { users } = unwrap(await admin.auth.admin.listUsers({ page, perPage: 200 }));
    all.push(...users);
    if (users.length < 200) break;
  }
  return all;
}

async function main() {
  const [command, file] = process.argv.slice(2);
  const admin = getAdminClient();

  if (command === "create") {
    const user = await createQaUser(admin);
    fs.writeFileSync(file, JSON.stringify(user));
    console.log(`QA user created: ${user.email}`);
  } else if (command === "delete") {
    const user = JSON.parse(fs.readFileSync(file, "utf8"));
    await deleteQaUser(admin, user.id);
    fs.unlinkSync(file);
    console.log(`QA user deleted: ${user.email}`);
  } else if (command === "delete-email") {
    // Only throwaway QA addresses can be removed this way.
    const email = file || "";
    if (!/^qa-[a-z0-9-]+@jobbook-demo\.com$/.test(email)) {
      throw new Error("delete-email only accepts qa-...@jobbook-demo.com addresses.");
    }
    const users = await listAllUsers(admin);
    const user = users.find((item) => item.email === email);
    if (!user) throw new Error(`No user with the address ${email}.`);
    await deleteQaUser(admin, user.id);
    console.log(`QA user deleted: ${email}`);
  } else if (command === "sweep") {
    const users = await listAllUsers(admin);
    const demo = users.find((user) => user.email === DEMO_EMAIL);
    const removed = unwrap(
      await admin
        .from("jobs")
        .delete()
        .eq("user_id", demo.id)
        .like("title", `${QA_TITLE_PREFIX}%`)
        .select("title")
    );
    console.log(`Removed ${removed.length} QA job(s) from the demo user.`);
  } else if (command === "list") {
    const users = await listAllUsers(admin);
    const jobs = unwrap(await admin.from("jobs").select("user_id, title").order("title"));
    for (const user of users) {
      const titles = jobs.filter((job) => job.user_id === user.id).map((job) => job.title);
      console.log(`${user.email}: ${titles.length} job(s)${titles.length ? " - " : ""}${titles.join(" | ")}`);
    }
  } else {
    console.log("Usage: node tests/qa-user.js create|delete <file>, delete-email <address>, sweep, or list");
    process.exit(1);
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error(`qa-user failed: ${err.message}`);
    process.exit(1);
  });
}

module.exports = { createQaUser, deleteQaUser, QA_TITLE_PREFIX };
