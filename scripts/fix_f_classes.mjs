import { createClient } from "@supabase/supabase-js";
import fs from "fs";

const env = fs.readFileSync(".env.local", "utf8");
let url = "";
let key = "";
env.split("\n").forEach((l) => {
  const [k, ...v] = l.split("=");
  const val = v.join("=").trim().replace(/^['"]|['"]$/g, "");
  if (k.trim() === "NEXT_PUBLIC_SUPABASE_URL") url = val;
  if (k.trim() === "SUPABASE_SERVICE_ROLE_KEY") key = val;
});

const supabase = createClient(url, key);

async function run() {
  console.log("Restoring the 80 original F3 students back to F2...");

  // Update the 80 students whose updated_at matches 2026-11-24T07:13:56.965182+00:00 (or gte 07:13:00Z)
  const { data: updated, error } = await supabase
    .from("students")
    .update({ class_name: "F2", updated_at: new Date().toISOString() })
    .eq("class_name", "F1")
    .gte("updated_at", "2026-11-24T07:13:00Z")
    .select("cicno, student_name");

  if (error) {
    console.error("Error restoring to F2:", error);
    return;
  }

  console.log(`Successfully restored ${updated?.length || 0} students to class F2.`);

  // Verify full class breakdown
  const { data: allStudents, error: errAll } = await supabase
    .from("students")
    .select("class_name");

  if (errAll) {
    console.error("Error fetching all students:", errAll);
    return;
  }

  const counts = {};
  allStudents.forEach((s) => {
    const c = s.class_name;
    counts[c] = (counts[c] || 0) + 1;
  });

  console.log("\n--- FINAL CLASS BREAKDOWN IN DATABASE ---");
  console.table(counts);
}

run();
