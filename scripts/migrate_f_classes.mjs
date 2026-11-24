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
  console.log("Starting migration of F2 -> F1 and F3 -> F2...");

  // 1. Update F2 -> F1
  const { data: updatedF2, error: errF2 } = await supabase
    .from("students")
    .update({ class_name: "F1", updated_at: new Date().toISOString() })
    .ilike("class_name", "F2")
    .select("cicno");

  if (errF2) {
    console.error("Error migrating F2 to F1:", errF2);
    return;
  }
  console.log(`Successfully migrated ${updatedF2?.length || 0} students from F2 -> F1.`);

  // 2. Update F3 -> F2
  const { data: updatedF3, error: errF3 } = await supabase
    .from("students")
    .update({ class_name: "F2", updated_at: new Date().toISOString() })
    .ilike("class_name", "F3")
    .select("cicno");

  if (errF3) {
    console.error("Error migrating F3 to F2:", errF3);
    return;
  }
  console.log(`Successfully migrated ${updatedF3?.length || 0} students from F3 -> F2.`);

  // 3. Verification
  const { count: f1Count } = await supabase
    .from("students")
    .select("*", { count: "exact", head: true })
    .eq("class_name", "F1");

  const { count: f2Count } = await supabase
    .from("students")
    .select("*", { count: "exact", head: true })
    .eq("class_name", "F2");

  const { count: f3Count } = await supabase
    .from("students")
    .select("*", { count: "exact", head: true })
    .eq("class_name", "F3");

  console.log("\n--- VERIFICATION AFTER MIGRATION ---");
  console.log(`F1 count: ${f1Count} (expected: 113)`);
  console.log(`F2 count: ${f2Count} (expected: 80)`);
  console.log(`F3 count: ${f3Count} (expected: 0)`);
}

run();
