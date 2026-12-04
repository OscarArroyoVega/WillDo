// Creates the tables, a demo user, and sample data.
// Run with `node seed.js` (from server/) or `node server/seed.js` (from the project root).
// Safe to run more than once.

require("./env").loadEnv([
  "SUPABASE_URL",
  "SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SECRET_KEY",
  "DATABASE_URL",
]);

// Seeded answers always come from the built-in engine, so the seed gives the
// same result every time and never calls the Claude API.
delete process.env.ANTHROPIC_API_KEY;

const { migrate } = require("./migrate");
const { getAdminClient } = require("./supabase");
const { answerQuestion } = require("./lib/answerEngine");
const seedData = require("./seedData");

const DEMO_EMAIL = "demo@jobbook-demo.com";
const DEMO_PASSWORD = "Jobbook-Demo-2026";

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

function unwrap({ data, error }) {
  if (error) throw new Error(error.message);
  return data;
}

// Finds the demo user, or creates them. Either way the password ends up as DEMO_PASSWORD.
async function ensureDemoUser(supabase) {
  for (let page = 1; ; page += 1) {
    const { users } = unwrap(await supabase.auth.admin.listUsers({ page, perPage: 200 }));
    const existing = users.find((user) => user.email === DEMO_EMAIL);
    if (existing) {
      unwrap(
        await supabase.auth.admin.updateUserById(existing.id, {
          password: DEMO_PASSWORD,
          email_confirm: true,
        })
      );
      console.log("Demo user already exists. Reusing it.");
      return existing.id;
    }
    if (users.length < 200) break;
  }

  const { user } = unwrap(
    await supabase.auth.admin.createUser({
      email: DEMO_EMAIL,
      password: DEMO_PASSWORD,
      email_confirm: true, // the demo user can log in straight away
    })
  );
  console.log("Demo user created.");
  return user.id;
}

async function seedJob(supabase, userId, jobData, now) {
  const createdAt = now - jobData.createdDaysAgo * DAY;

  const job = unwrap(
    await supabase
      .from("jobs")
      .insert({
        user_id: userId,
        title: jobData.title,
        output_style: jobData.output_style,
        created_at: new Date(createdAt).toISOString(),
        updated_at: new Date(createdAt + 20 * MINUTE).toISOString(),
      })
      .select("id")
      .single()
  );

  // Sources are a few minutes apart so their order (and citation numbers) is fixed.
  const sources = unwrap(
    await supabase
      .from("sources")
      .insert(
        jobData.sources.map((source, index) => ({
          job_id: job.id,
          user_id: userId,
          title: source.title,
          kind: source.kind,
          file_name: source.file_name,
          content: source.content,
          char_count: source.content.length,
          created_at: new Date(createdAt + (index + 1) * 4 * MINUTE).toISOString(),
        }))
      )
      .select("id, title, content, created_at")
      .order("created_at", { ascending: true })
  );

  if (!jobData.question) return;

  // One saved question and answer, asked "yesterday".
  const askedAt = now - DAY;
  const answer = await answerQuestion({
    question: jobData.question,
    sources,
    outputStyle: jobData.output_style,
    history: [],
  });

  unwrap(
    await supabase.from("messages").insert([
      {
        job_id: job.id,
        user_id: userId,
        role: "user",
        content: jobData.question,
        output_style: null,
        engine: null,
        citations: [],
        created_at: new Date(askedAt).toISOString(),
      },
      {
        job_id: job.id,
        user_id: userId,
        role: "assistant",
        content: answer.content,
        output_style: jobData.output_style,
        engine: answer.engine,
        citations: answer.citations,
        created_at: new Date(askedAt + 2000).toISOString(),
      },
    ])
  );
  unwrap(
    await supabase
      .from("jobs")
      .update({ updated_at: new Date(askedAt + 2000).toISOString() })
      .eq("id", job.id)
  );
}

async function seed() {
  await migrate();

  const supabase = getAdminClient();
  const userId = await ensureDemoUser(supabase);

  // Remove the sample jobs from any earlier run. Their sources and messages
  // go with them. Jobs the demo user created by hand are left alone.
  const titles = seedData.jobs.map((job) => job.title);
  unwrap(await supabase.from("jobs").delete().eq("user_id", userId).in("title", titles));

  const now = Date.now();
  for (const jobData of seedData.jobs) {
    await seedJob(supabase, userId, jobData, now);
    console.log(`Seeded job: ${jobData.title} (${jobData.sources.length} sources)`);
  }

  console.log("");
  console.log("Seed complete. Log in with:");
  console.log(`  Email:    ${DEMO_EMAIL}`);
  console.log(`  Password: ${DEMO_PASSWORD}`);
}

seed().catch((err) => {
  console.error(`Seed failed: ${err.message}`);
  process.exit(1);
});
