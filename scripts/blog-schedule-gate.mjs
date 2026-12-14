import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

// Delayed triggers can arrive out of order. Only the first recorded
// scheduled run for the slot may enter generation, even if it fails.
export function shouldGenerate({ date, runId, attempt, runs }) {
  const midnight = new Date(`${date}T00:00:00Z`);
  if (![1, 5].includes(midnight.getUTCDay()) || attempt !== "1") return false;
  if (!Array.isArray(runs) || !runs.some((run) => String(run.id) === runId)) {
    throw new Error("Cannot verify the current scheduled run in Actions history.");
  }
  const eligible = runs
    .filter((run) => run.event === "schedule" && run.head_branch === "main"
      && run.created_at.startsWith(date) && run.created_at.slice(11, 16) >= "17:07")
    .sort((a, b) => a.run_number - b.run_number);
  return String(eligible[0]?.id) === runId;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [date, runId, attempt] = process.argv.slice(2);
  const runs = JSON.parse(readFileSync(0, "utf8")).flatMap((page) => page.workflow_runs);
  console.log(shouldGenerate({ date, runId, attempt, runs }));
}
