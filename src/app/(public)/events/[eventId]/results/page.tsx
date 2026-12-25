import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getEventResults } from "@/data/event-results";
import { PublicEventResultsView } from "@/features/events/public-event-results";

export const metadata: Metadata = {
  title: "対戦表・結果",
};

type EventResultsPageProps = {
  params: Promise<{
    eventId: string;
  }>;
};

export default async function EventResultsPage({ params }: EventResultsPageProps) {
  const { eventId } = await params;
  const results = getEventResults(eventId);

  // 結果データがない大会は、直接アクセスされても表示しない。
  if (!results) {
    notFound();
  }

  return <PublicEventResultsView results={results} />;
}
