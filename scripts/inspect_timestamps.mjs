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
  const { data: students, error } = await supabase
    .from("students")
    .select("cicno, student_name, class_name, updated_at, created_at")
    .eq("class_name", "F1")
    .order("updated_at", { ascending: false });

  if (error) {
    console.error(error);
    return;
  }

  console.log(`Total students in F1: ${students.length}`);
  
  // Group by updated_at
  const byUpdated = {};
  students.forEach((s) => {
    const t = s.updated_at || "null";
    if (!byUpdated[t]) byUpdated[t] = [];
    byUpdated[t].push(s);
  });

  console.log("\nGrouped by updated_at:");
  for (const [time, list] of Object.entries(byUpdated)) {
    console.log(`Timestamp: ${time} -> Count: ${list.length}`);
  }
}

run();
