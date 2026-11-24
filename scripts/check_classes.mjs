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
  const { data, error } = await supabase
    .from("students")
    .select("cicno, student_name, class_name");

  if (error) {
    console.error("Error fetching students:", error);
    return;
  }

  const counts = {};
  data.forEach((s) => {
    const c = s.class_name;
    counts[c] = (counts[c] || 0) + 1;
  });

  console.log("Class counts in database:");
  console.table(counts);

  const fStudents = data.filter((s) => s.class_name && s.class_name.toUpperCase().startsWith("F"));
  console.log(`Total F-class students: ${fStudents.length}`);
  
  const byF = {};
  fStudents.forEach((s) => {
    byF[s.class_name] = (byF[s.class_name] || 0) + 1;
  });
  console.log("F Breakdown:", byF);
}

run();
