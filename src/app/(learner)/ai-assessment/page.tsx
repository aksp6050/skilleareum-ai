// The daily validation was unified with the AI Assessment tile on the
// dashboard (QuickCheck) — one assessment, one score, one roadmap update.
// Old links land here and bounce into the dashboard with the modal open.
import { redirect } from "next/navigation";

export default function AssessmentPage() {
  redirect("/dashboard?check=1");
}
