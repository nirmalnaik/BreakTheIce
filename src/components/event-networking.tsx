"use client";

import { useEffect, useState, useTransition } from "react";
import { ArrowRight, Check, Pencil, Sparkles } from "lucide-react";
import { loadEventNetworking, saveEventIntent } from "@/app/event-actions";
import type {
  EventIntent,
  Event,
  Profile,
  MatchRecommendation,
} from "@/lib/types";
import { Avatar } from "./brand";

export const intentQuestions = [
  [
    "looking_for",
    "What are you looking for?",
    "A cofounder, feedback, a new opportunity…",
  ],
  [
    "working_on",
    "What are you currently working on?",
    "The project, idea, or challenge on your mind",
  ],
  [
    "people_to_meet",
    "What kind of people would you like to meet?",
    "Designers, builders, founders, mentors…",
  ],
  [
    "topics",
    "What technologies or topics interest you?",
    "Supabase, AI, design systems, climate…",
  ],
  [
    "success_looks_like",
    "What would make this event successful for you?",
    "Three thoughtful conversations and a new collaborator",
  ],
] as const;

const demoPlans = new Map<string, EventIntent>();
const demoRecommendations = new Map<string, MatchRecommendation[]>();

export function EventNetworking({
  event,
  userId,
  demo,
  people = [],
  onPerson,
}: {
  event: Event;
  userId: string;
  demo: boolean;
  people?: Profile[];
  onPerson?: (person: Profile, draft?: string) => void;
}) {
  const [intent, setIntent] = useState<EventIntent | null>(null);
  const [editing, setEditing] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [matches, setMatches] = useState<MatchRecommendation[]>([]);
  const [matchMessage, setMatchMessage] = useState("");
  const [generating, startGeneration] = useTransition();
  const [copied, setCopied] = useState("");
  const [pending, startTransition] = useTransition();
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const result = demo
          ? {
              intent: demoPlans.get(event.id) ?? null,
              matches: demoRecommendations.get(event.id) ?? [],
            }
          : await loadEventNetworking(event.id);
        if (!active) return;
        if (result.intent) {
          setIntent(result.intent);
          setEditing(false);
        }
        if (result.matches) setMatches(result.matches);
        if ("error" in result && result.error) setError(result.error);
      } catch {
        if (active)
          setError("We couldn’t load your event plan. Please try again.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [event.id, demo]);

  async function save(form: FormData) {
    setError("");
    try {
      if (!demo) {
        const result = await saveEventIntent(event.id, form);
        if (result.error) {
          setError(result.error);
          return;
        }
      }
      const answers = Object.fromEntries(
        intentQuestions.map(([key]) => [
          key,
          String(form.get(key) || "").trim(),
        ]),
      );
      const next = {
        event_id: event.id,
        profile_id: userId,
        ...answers,
        ai_consent: form.get("ai_consent") === "on",
        updated_at: new Date().toISOString(),
      } as EventIntent;
      if (demo) demoPlans.set(event.id, next);
      setIntent(next);
      setEditing(false);
      setMatches([]);
      if (demo) demoRecommendations.delete(event.id);
    } catch {
      setError("We couldn’t save your event plan. Please try again.");
    }
  }

  function findPeople() {
    startGeneration(async () => {
      setError("");
      setMatchMessage("");
      if (demo) {
        const sample = people.slice(0, 3).map((person) => ({
          attendee_id: person.id,
          reason: `Sample recommendation: ${person.headline}. They’re curious about ${person.interests.join(", ")}.`,
          icebreaker: `I saw you’re interested in ${person.interests[0] || "this community"}. I’m working on ${intent?.working_on || "a new idea"}. What would you enjoy comparing notes on?`,
          topics: person.interests.slice(0, 3),
          your_fact: intent?.working_on || "",
          their_fact: person.headline,
        }));
        demoRecommendations.set(event.id, sample);
        setMatches(sample);
        setMatchMessage(
          "Sample recommendations for this fictional event. No Gemini request was made.",
        );
        return;
      }
      try {
        const response = await fetch("/api/matches", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ eventId: event.id }),
        });
        const result = await response.json();
        if (!response.ok) {
          setError(result.error || "Recommendations couldn’t be generated.");
          return;
        }
        setMatches(result.matches || []);
        setMatchMessage(result.message || "");
      } catch {
        setError(
          "Your connection was interrupted. Your event plan is saved; try again.",
        );
      }
    });
  }

  async function copyIcebreaker(match: MatchRecommendation) {
    try {
      await navigator.clipboard.writeText(match.icebreaker);
      setCopied(match.attendee_id);
    } catch {
      setMatchMessage(
        "Copy isn’t available here. Select the icebreaker text to copy it.",
      );
    }
  }

  return (
    <section className="event-plan">
      <div className="attendees-heading">
        <h3>
          <Sparkles size={17} /> Your intention, for this event
        </h3>
        {intent && !editing && (
          <button className="quiet-button" onClick={() => setEditing(true)}>
            <Pencil size={12} /> Edit plan
          </button>
        )}
      </div>
      <p className="attendees-intro">
        A little context makes a better connection. These answers belong to this
        event, separate from your professional profile.
      </p>
      {loading ? (
        <p className="field-hint">Loading your event plan…</p>
      ) : editing ? (
        <form
          className="event-intent-form"
          action={(form) => startTransition(() => save(form))}
        >
          {intentQuestions.map(([key, label, placeholder]) => (
            <label key={key}>
              {label}
              <textarea
                className="form-input"
                name={key}
                placeholder={placeholder}
                defaultValue={intent?.[key] ?? ""}
                required
                maxLength={1200}
                rows={2}
              />
            </label>
          ))}
          <label className="consent-check">
            <input
              type="checkbox"
              name="ai_consent"
              defaultChecked={intent?.ai_consent ?? false}
            />
            <span>
              Use Gemini to help me find my people. I consent to sharing my
              professional profile, selected public GitHub work, and these event
              answers with Google Gemini for recommendations. Consenting
              attendees at this event can see my answers for matching. Private
              notes and messages are never used.
            </span>
          </label>
          {error && (
            <p className="form-message form-error" role="alert">
              {error}
            </p>
          )}
          <button className="button button-primary" disabled={pending}>
            {pending ? "Saving your intention…" : "Save my event intention"}
            <ArrowRight size={16} />
          </button>
        </form>
      ) : (
        <>
          <div className="saved-intent">
            <Check size={16} />
            <div>
              <strong>{intent?.looking_for}</strong>
              <span>{intent?.working_on}</span>
            </div>
          </div>
          <p className="field-hint">
            {intent?.ai_consent
              ? "Your plan is ready for AI recommendations."
              : "AI matching is off. Edit your plan to opt in, or browse the attendees below."}
          </p>
        </>
      )}
      {!loading && !editing && intent?.ai_consent && (
        <div className="matchmaking">
          <div className="match-heading">
            <span className="eyebrow">
              <Sparkles size={14} />
              {demo ? "SAMPLE HELLOS" : "YOUR GEMINI INTRODUCTIONS"}
            </span>
            <button
              className="button button-primary"
              disabled={generating}
              onClick={findPeople}
            >
              {generating
                ? "Finding your people…"
                : matches.length
                  ? "Refresh my three"
                  : "Find my three people"}
              <Sparkles size={15} />
            </button>
          </div>
          <p className="field-hint">
            {generating
              ? "Looking for shared interests, complementary work, and good reasons to meet."
              : "Only attendees who joined this event and opted in can be recommended. Up to three people, with evidence from what you each shared."}
          </p>
          {matchMessage && (
            <p className="form-message" role="status">
              {matchMessage}
            </p>
          )}
          <div className="match-list">
            {matches.map((match, index) => {
              const person = people.find(
                (person) => person.id === match.attendee_id,
              );
              if (!person) return null;
              return (
                <article className="match-card" key={match.attendee_id}>
                  <button
                    className="match-person"
                    onClick={() => onPerson?.(person, match.icebreaker)}
                  >
                    <span className="match-number">0{index + 1}</span>
                    <Avatar name={person.name} index={index + 1} />
                    <span>
                      <strong>{person.name}</strong>
                      <small>{person.headline}</small>
                    </span>
                  </button>
                  <p className="match-reason">{match.reason}</p>
                  <div className="icebreaker">
                    <span className="eyebrow">TRY THIS FIRST HELLO</span>
                    <p>{match.icebreaker}</p>
                    <button
                      className="quiet-button"
                      onClick={() => copyIcebreaker(match)}
                    >
                      {copied === match.attendee_id
                        ? "Copied!"
                        : "Copy icebreaker"}
                    </button>
                  </div>
                  <div className="discussion-topics">
                    <strong>Take it into the room</strong>
                    {match.topics.map((topic, i) => (
                      <span key={i}>{topic}</span>
                    ))}
                  </div>
                  <button
                    className="text-action"
                    onClick={() => onPerson?.(person, match.icebreaker)}
                  >
                    Get to know {person.name.split(" ")[0]}
                    <ArrowRight size={15} />
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      )}
      {error && !editing && (
        <p role="alert" className="form-message form-error">
          {error}
        </p>
      )}
    </section>
  );
}
