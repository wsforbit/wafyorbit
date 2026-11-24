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
  const { data: f2Students, error: err2 } = await supabase
    .from("students")
    .select("cicno, student_name, class_name")
    .ilike("class_name", "F2");

  const { data: f3Students, error: err3 } = await supabase
    .from("students")
    .select("cicno, student_name, class_name")
    .ilike("class_name", "F3");

  const { data: f1Students, error: err1 } = await supabase
    .from("students")
    .select("cicno, student_name, class_name")
    .ilike("class_name", "F1");

  console.log("F1 count:", f1Students?.length || 0);
  console.log("F2 count:", f2Students?.length || 0);
  console.log("F3 count:", f3Students?.length || 0);
}

run();
