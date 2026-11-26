import { redirect } from "next/navigation";
import { currentUserId } from "@/auth";
import { db } from "@/lib/db";
import { LangToggle } from "@/components/LanguageProvider";

export default async function OnboardingLayout({ children }: { children: React.ReactNode }) {
  const userId = await currentUserId();
  if (!userId) redirect("/");

  const profile = await db.learnerProfile.findUnique({ where: { userId } });
  if (profile?.varc && profile?.archetype) redirect("/dashboard");

  return (
    <main className="flex min-h-screen flex-col px-4 py-6">
      <div className="mb-4 flex justify-end">
        <LangToggle />
      </div>
      <div className="flex flex-1 items-center justify-center">{children}</div>
    </main>
  );
}
