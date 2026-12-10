import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { geminiJSON } from "@/lib/gemini";
import { matchingFacts, matchSchema, validateMatches } from "@/lib/matchmaking";

export const maxDuration = 60;
const headers = { "Cache-Control": "private, no-store" };
const fail = (error: string, status: number) =>
  NextResponse.json({ error }, { status, headers });

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin)
    return fail("This request must come from BreakTheIce.", 403);
  let eventId: string;
  try {
    const raw = await request.text();
    if (raw.length > 2000) return fail("Invalid request.", 400);
    eventId = JSON.parse(raw).eventId;
    if (typeof eventId !== "string" || !/^[0-9a-f-]{36}$/i.test(eventId))
      return fail("Choose a valid event.", 400);
  } catch {
    return fail("Choose a valid event.", 400);
  }
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return fail("Sign in to find your people.", 401);
    const [viewer, ownIntent, attendance] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).single(),
      supabase
        .from("event_intents")
        .select("*")
        .eq("event_id", eventId)
        .eq("profile_id", user.id)
        .maybeSingle(),
      supabase
        .from("event_attendees")
        .select("profile_id")
        .eq("event_id", eventId),
    ]);
    if (ownIntent.error || attendance.error)
      return fail(
        "Event matching is being set up. Apply the networking migration first.",
        503,
      );
    if (
      !viewer.data ||
      !attendance.data?.some((row) => row.profile_id === user.id)
    )
      return fail("Join this event and complete your profile first.", 403);
    if (!ownIntent.data?.ai_consent)
      return fail(
        "Save your event plan and opt in to Gemini matching first.",
        403,
      );
    if (!process.env.GEMINI_API_KEY)
      return fail(
        "AI matching is being connected. You can meet the attendees below while the host adds GEMINI_API_KEY.",
        503,
      );
    const intents = await supabase
      .from("event_intents")
      .select("*")
      .eq("event_id", eventId)
      .eq("ai_consent", true)
      .neq("profile_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(60);
    if (intents.error)
      return fail("We couldn’t load attendee intentions. Please retry.", 503);
    const eligibleIds = (intents.data ?? [])
      .map((intent) => intent.profile_id)
      .filter((id) => attendance.data.some((row) => row.profile_id === id));
    if (!eligibleIds.length)
      return NextResponse.json(
        {
          matches: [],
          message:
            "You’re ready. Other attendees need to save their event plan and opt in before we can recommend them.",
        },
        { headers },
      );
    const profiles = await supabase
      .from("profiles")
      .select("*")
      .in("id", eligibleIds)
      .eq("onboarded", true);
    if (profiles.error)
      return fail("We couldn’t load attendee profiles. Please retry.", 503);
    const candidates = (profiles.data ?? []).flatMap((profile) => {
      const intent = intents.data?.find(
        (intent) => intent.profile_id === profile.id,
      );
      return intent ? [matchingFacts(profile, intent)] : [];
    });
    if (!candidates.length)
      return NextResponse.json(
        {
          matches: [],
          message:
            "No consenting attendees with completed profiles yet. Check back shortly.",
        },
        { headers },
      );
    const { data: claimed, error: claimError } = await supabase.rpc(
      "claim_match_generation",
      { p_event_id: eventId },
    );
    if (claimError)
      return fail(
        "AI matching needs the networking migration. Please contact the host.",
        503,
      );
    if (!claimed)
      return fail(
        "Give your last request a moment. You can generate again in 30 seconds.",
        429,
      );
    const person = matchingFacts(viewer.data, ownIntent.data);
    const output = await geminiJSON(
      JSON.stringify({
        task: `Choose the ${Math.min(3, candidates.length)} most relevant attendees for this person. Use a distinct attendee_id per recommendation. All fact IDs must be copied from the appropriate person's facts.`,
        viewer: person,
        candidates,
      }),
      matchSchema(person, candidates),
    );
    const matches = validateMatches(output, person, candidates);
    // Confirm current attendance and consent before showing a generated result.
    const currentIntents = await supabase
      .from("event_intents")
      .select("profile_id")
      .eq("event_id", eventId)
      .eq("ai_consent", true)
      .in("profile_id", [
        user.id,
        ...matches.map((match) => match.attendee_id),
      ]);
    if (
      currentIntents.error ||
      !currentIntents.data?.some((intent) => intent.profile_id === user.id)
    )
      return fail(
        "Your event plan changed. Please review your consent and try again.",
        409,
      );
    const currentIds = new Set(
      currentIntents.data.map((intent) => intent.profile_id),
    );
    const visible = matches.filter((match) =>
      currentIds.has(match.attendee_id),
    );
    const saved = await supabase
      .from("event_matches")
      .upsert({
        event_id: eventId,
        profile_id: user.id,
        matches: visible,
        created_at: new Date().toISOString(),
      });
    return NextResponse.json(
      {
        matches: visible,
        ...(saved.error
          ? {
              message:
                "Recommendations are ready, but couldn’t be saved. You can still use them now.",
            }
          : {}),
      },
      { headers },
    );
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    if (code === "AI_RATE_LIMITED")
      return fail(
        "Gemini is busy or its quota is exhausted. Try again shortly; your event plan is saved.",
        429,
      );
    if (code === "AI_MODEL_UNAVAILABLE")
      return fail(
        "The configured Gemini model is unavailable. The host can set GEMINI_MODEL to an enabled model.",
        503,
      );
    return fail(
      "We couldn’t complete your recommendations. No attendee details were invented. Please try again or browse the attendees below.",
      503,
    );
  }
}
