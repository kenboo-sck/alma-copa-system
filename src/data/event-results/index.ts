import "server-only";

import { copaAlmaNorth2026 } from "@/data/event-results/copa-alma-north-2026";
import type { EventResults } from "@/lib/event-results/types";

const RESULTS_BY_EVENT_ID: Record<string, EventResults> = {
  [copaAlmaNorth2026.eventId]: copaAlmaNorth2026,
};

export function getEventResults(eventId: string): EventResults | null {
  return RESULTS_BY_EVENT_ID[eventId] ?? null;
}
