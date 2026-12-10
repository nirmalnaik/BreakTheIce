"use client";

import { useEffect, useState, useTransition } from "react";
import { ArrowRight, Check, Pencil, Sparkles } from "lucide-react";
import { loadEventNetworking, saveEventIntent } from "@/app/event-actions";
import type { EventIntent, Event, Profile } from "@/lib/types";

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

export function EventNetworking({
  event,
  userId,
  demo,
}: {
  event: Event;
  userId: string;
  demo: boolean;
  people?: Profile[];
  onPerson?: (person: Profile) => void;
}) {
  const [intent, setIntent] = useState<EventIntent | null>(null);
  const [editing, setEditing] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const result = demo
          ? { intent: demoPlans.get(event.id) ?? null }
          : await loadEventNetworking(event.id);
        if (!active) return;
        if (result.intent) {
          setIntent(result.intent);
          setEditing(false);
        }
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
    } catch {
      setError("We couldn’t save your event plan. Please try again.");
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
      {error && !editing && (
        <p role="alert" className="form-message form-error">
          {error}
        </p>
      )}
    </section>
  );
}
