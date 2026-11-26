import { db } from "@/lib/db";
import { requireLearner } from "@/lib/session";
import { MentorChat } from "@/components/mentor/MentorChat";

export default async function MentorPage() {
  const { userId } = await requireLearner();
  const history = await db.mentorMessage.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    take: 50,
  });

  return (
    <MentorChat
      initialMessages={history.map((m) => ({ role: m.role as "user" | "mentor", content: m.content }))}
    />
  );
}
