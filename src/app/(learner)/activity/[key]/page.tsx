import { notFound, redirect } from "next/navigation";
import { requireLearner } from "@/lib/session";
import { ACTIVITIES, ACTIVITY_BY_KEY } from "@/lib/activities";
import { getDayProgress } from "@/lib/progress";
import { loadActivityContent } from "@/lib/activityContent";
import { ActivityHost } from "@/components/activities/ActivityHost";

export default async function ActivityPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const def = ACTIVITY_BY_KEY[key];
  if (!def) notFound();

  const { userId, user, profile } = await requireLearner();

  // Sequential unlock guard (server-side)
  const progress = await getDayProgress(userId, profile.currentDay);
  const idx = ACTIVITIES.findIndex((a) => a.key === key);
  const allPrevDone = ACTIVITIES.slice(0, idx).every((a) => progress.done[a.key]?.passed);
  if (!allPrevDone) redirect("/my-journey");

  const lang = user.lang === "es" ? "es" : "en";
  const content = await loadActivityContent(key, profile.currentDay, lang);

  return <ActivityHost activityKey={key} content={content} day={profile.currentDay} />;
}
