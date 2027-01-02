// Fills candidates.lead_coach_ids / support_ids from the Lead Coach / Support text.
//   npx tsx scripts/backfill-assignments.ts            dry run: prints what would change, writes nothing
//   npx tsx scripts/backfill-assignments.ts --apply    writes the ids
// Run data/migrations/20270104_candidates_assigned_staff_ids.sql first.
// Names that match no staff account, or more than one, are reported and left out of the ids
// (the text column is never touched, so nothing is lost).
import { getCandidates, getUsers } from "../lib/db";
import { supabase } from "../lib/supabase";
import { deriveAssignmentIds } from "../lib/assignment";

process.loadEnvFile?.(".env.local");

(async () => {
  const apply = process.argv.includes("--apply");
  const [candidates, users] = await Promise.all([getCandidates(), getUsers()]);
  const staff = users.filter((u) => u.role === "admin" || u.role === "team_member");
  const byId = new Map(staff.map((u) => [u.id, u.name]));

  let changed = 0, same = 0, noNames = 0;
  const problems: string[] = [];
  for (const c of candidates) {
    if (!c.leadCoach && !c.support) { noNames++; continue; }
    const d = deriveAssignmentIds(c.leadCoach, c.support, staff);
    for (const n of d.unresolved) problems.push(`NO ACCOUNT   "${n}"  — ${c.candidateName}`);
    for (const n of d.ambiguous) problems.push(`AMBIGUOUS    "${n}"  — ${c.candidateName}`);
    const same_ =
      JSON.stringify(d.leadCoachIds) === JSON.stringify(c.leadCoachIds ?? []) &&
      JSON.stringify(d.supportIds) === JSON.stringify(c.supportIds ?? []);
    if (same_) { same++; continue; }
    changed++;
    console.log(`${c.candidateName}: lead [${d.leadCoachIds.map((i) => byId.get(i)).join(", ")}]  support [${d.supportIds.map((i) => byId.get(i)).join(", ")}]`);
    if (apply) {
      const { error } = await supabase.from("candidates").update({ lead_coach_ids: d.leadCoachIds, support_ids: d.supportIds }).eq("id", c.id);
      if (error) { console.error(`  FAILED: ${error.message}`); process.exitCode = 1; }
    }
  }
  console.log(`\n${apply ? "APPLIED" : "DRY RUN"}: ${changed} to update, ${same} already correct, ${noNames} with no coach names, ${candidates.length} total.`);
  if (problems.length) { console.log(`\nNeeds a human (${problems.length}):`); [...new Set(problems)].forEach((p) => console.log("  " + p)); }
})();
