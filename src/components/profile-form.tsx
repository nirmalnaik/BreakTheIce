"use client";

import { useActionState } from "react";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import { saveProfile } from "@/app/actions";
import type { Profile } from "@/lib/types";

export function ProfileForm({ profile }: { profile: Profile | null }) {
  const [state, action, pending] = useActionState(saveProfile, {});
  const goals = [
    "Find collaborators",
    "Meet my community",
    "Explore opportunities",
    "Share what I know",
    "Find a mentor",
    "Make new friends",
  ];
  return (
    <form className="onboarding-form" action={action}>
      <label>
        Your name <span>*</span>
        <input
          className="form-input"
          name="name"
          placeholder="What should we call you?"
          defaultValue={profile?.name}
          required
          maxLength={80}
          autoComplete="name"
        />
      </label>
      <label>
        Your professional headline <span>*</span>
        <input
          className="form-input"
          name="headline"
          placeholder="Product designer, curious builder, coffee enthusiast…"
          defaultValue={profile?.headline}
          required
          maxLength={160}
        />
        <small>A little about what you do. A little about who you are.</small>
      </label>
      <label>
        A little more about you
        <textarea
          className="form-input"
          name="bio"
          placeholder="What are you working on? What lights you up?"
          defaultValue={profile?.bio}
          maxLength={1000}
          rows={3}
        />
      </label>
      <label>
        Your interests <span>*</span>
        <input
          className="form-input"
          name="interests"
          placeholder="Design, startups, sustainability, really good coffee"
          defaultValue={profile?.interests.join(", ")}
          required
          maxLength={500}
        />
        <small>
          Separate with commas. Pick 1–12 interests, up to 40 characters each.
        </small>
      </label>
      <fieldset>
        <legend>
          What brings you here? <span>*</span>
        </legend>
        <p className="field-hint">
          Pick at least one. There’s no wrong reason to connect.
        </p>
        <div className="goal-options">
          {goals.map((goal) => (
            <label className="goal-option" key={goal}>
              <input
                type="checkbox"
                name="goals"
                value={goal}
                defaultChecked={profile?.networking_goals.includes(goal)}
              />
              <span>
                <Check size={14} />
                {goal}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <p className="profile-visibility">
        <Sparkles size={16} /> Your profile and event RSVPs are visible to
        signed-in members. Your email is never shown.
      </p>
      {state.error && (
        <p className="form-message form-error" role="alert">
          {state.error}
        </p>
      )}
      <button className="button button-primary auth-submit" disabled={pending}>
        {pending
          ? "Saving your introduction…"
          : profile?.onboarded
            ? "Save your profile"
            : "Find my people"}
        <ArrowRight size={17} />
      </button>
    </form>
  );
}
