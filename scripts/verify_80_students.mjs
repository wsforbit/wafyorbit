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
    .select("cicno, student_name, class_name, updated_at")
    .eq("class_name", "F1")
    .gte("updated_at", "2026-11-24T07:13:00Z");

  console.log(`Found ${students.length} students updated during the second run (the 80 original F3 students):`);
  console.log(students.slice(0, 5));
}

run();
