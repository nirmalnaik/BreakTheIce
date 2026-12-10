"use server";

import { createClient } from "@/lib/supabase/server";
import type {
  ActionResult,
  EventIntent,
  MatchRecommendation,
} from "@/lib/types";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function loadEventNetworking(eventId: string): Promise<{
  intent?: EventIntent | null;
  matches?: MatchRecommendation[];
  error?: string;
}> {
  if (!uuid.test(eventId)) return { error: "Invalid event." };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to plan your event." };
  const [intent, matches] = await Promise.all([
    supabase
      .from("event_intents")
      .select("*")
      .eq("event_id", eventId)
      .eq("profile_id", user.id)
      .maybeSingle(),
    supabase
      .from("event_matches")
      .select("*")
      .eq("event_id", eventId)
      .eq("profile_id", user.id)
      .maybeSingle(),
  ]);
  if (intent.error || matches.error)
    return {
      error:
        "Event planning is being set up. Apply the networking migration, then try again.",
    };
  if (!intent.data?.ai_consent) return { intent: intent.data, matches: [] };
  const cached = matches.data?.matches ?? [];
  if (!cached.length) return { intent: intent.data, matches: [] };
  const eligible = await supabase
    .from("event_intents")
    .select("profile_id")
    .eq("event_id", eventId)
    .eq("ai_consent", true)
    .in(
      "profile_id",
      cached.map((match) => match.attendee_id),
    );
  const allowed = new Set(eligible.data?.map((intent) => intent.profile_id));
  return {
    intent: intent.data,
    matches: cached.filter((match) => allowed.has(match.attendee_id)),
  };
}

export async function saveEventIntent(
  eventId: string,
  form: FormData,
): Promise<ActionResult> {
  if (!uuid.test(eventId)) return { error: "Invalid event." };
  const answers = {
    looking_for: String(form.get("looking_for") ?? "").trim(),
    working_on: String(form.get("working_on") ?? "").trim(),
    people_to_meet: String(form.get("people_to_meet") ?? "").trim(),
    topics: String(form.get("topics") ?? "").trim(),
    success_looks_like: String(form.get("success_looks_like") ?? "").trim(),
  };
  if (Object.values(answers).some((answer) => !answer || answer.length > 1200))
    return {
      error: "Answer each question in 1–1200 characters. A sentence is enough.",
    };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to save your event plan." };
  const { data: attendance } = await supabase
    .from("event_attendees")
    .select("profile_id")
    .eq("event_id", eventId)
    .eq("profile_id", user.id)
    .maybeSingle();
  if (!attendance)
    return { error: "Join this event before creating your plan." };
  const { error } = await supabase.from("event_intents").upsert({
    event_id: eventId,
    profile_id: user.id,
    ...answers,
    ai_consent: form.get("ai_consent") === "on",
    updated_at: new Date().toISOString(),
  });
  if (error)
    return {
      error:
        "We couldn’t save your event plan. Check that the networking migration has been applied.",
    };
  return {
    success:
      "Your event intention is saved. Find the people worth saying hello to.",
  };
}
