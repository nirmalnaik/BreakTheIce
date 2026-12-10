"use client";

import { useActionState, useState, useTransition } from "react";
import {
  ArrowRight,
  Check,
  GitBranch as Github,
  Sparkles,
  X,
} from "lucide-react";
import { saveProfile } from "@/app/actions";
import { importGitHubProfile } from "@/app/github-actions";
import type { GitHubData, Profile } from "@/lib/types";

export function ProfileForm({
  profile,
  githubAvailable = false,
}: {
  profile: Profile | null;
  githubAvailable?: boolean;
}) {
  const [state, action, pending] = useActionState(saveProfile, {});
  const [importing, startImport] = useTransition();
  const [importError, setImportError] = useState("");
  const [github, setGithub] = useState<GitHubData | null>(
    profile?.github_data ?? null,
  );
  const [fields, setFields] = useState({
    name: profile?.name || "",
    headline: profile?.headline || "",
    bio: profile?.bio || "",
    interests: profile?.interests.join(", ") || "",
  });
  function importPublicWork() {
    startImport(async () => {
      try {
        const result = await importGitHubProfile();
        if (result.error || !result.data) {
          setImportError(result.error || "Import failed. Please try again.");
          return;
        }
        const data = result.data;
        setGithub(data);
        setFields((current) => ({
          name: current.name || data.name,
          headline:
            current.headline ||
            (data.company ? `Building at ${data.company}` : "Software builder"),
          bio: current.bio || data.bio,
          interests: current.interests || data.languages.join(", "),
        }));
        setImportError("");
      } catch {
        setImportError(
          "We couldn’t import your public work. Please try again.",
        );
      }
    });
  }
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
      {githubAvailable && (
        <section className="github-import">
          <div className="eyebrow">
            <Github size={16} /> YOUR WORK TELLS A STORY
          </div>
          <h3>Bring your public GitHub work.</h3>
          <p>
            By choosing Import, you consent to fetching your public profile, up
            to 8 original repositories, and their primary languages. Review
            everything below before saving. Your saved work is visible to
            members. No private repositories are accessed.
          </p>
          <button
            type="button"
            className="button button-dark"
            disabled={importing || pending}
            onClick={importPublicWork}
          >
            <Github size={16} />
            {importing
              ? "Reading public GitHub work…"
              : github
                ? "Refresh public GitHub work"
                : "Import public GitHub profile & repos"}
          </button>
          {importError && (
            <p role="alert" className="form-message form-error">
              {importError}
            </p>
          )}
        </section>
      )}
      <input
        type="hidden"
        name="github_data"
        value={JSON.stringify(github)}
        disabled={!github && !profile?.github_data}
      />
      {github && (
        <section className="github-review">
          <div className="attendees-heading">
            <h3>Review your public work</h3>
            <button
              type="button"
              className="quiet-button"
              onClick={() => setGithub(null)}
            >
              Remove import
            </button>
          </div>
          <a
            className="text-action"
            href={github.url}
            target="_blank"
            rel="noreferrer"
          >
            @{github.username} on GitHub ↗
          </a>
          <div className="interest-tags">
            {github.languages.map((language) => (
              <span key={language}>{language}</span>
            ))}
          </div>
          <p className="field-hint">
            Remove any repository you don’t want on your profile.
          </p>
          {github.repositories.map((repo) => (
            <div className="repo-review" key={repo.name}>
              <span>
                <strong>{repo.name}</strong>
                <small>
                  {repo.description || "Public repository"}
                  {repo.language && ` · ${repo.language}`}
                </small>
              </span>
              <button
                type="button"
                className="icon-button"
                aria-label={`Remove ${repo.name}`}
                onClick={() =>
                  setGithub((current) =>
                    current
                      ? {
                          ...current,
                          repositories: current.repositories.filter(
                            (item) => item.name !== repo.name,
                          ),
                        }
                      : null,
                  )
                }
              >
                <X size={15} />
              </button>
            </div>
          ))}
        </section>
      )}
      <label>
        Your name <span>*</span>
        <input
          className="form-input"
          name="name"
          placeholder="What should we call you?"
          value={fields.name}
          onChange={(e) =>
            setFields((current) => ({ ...current, name: e.target.value }))
          }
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
          value={fields.headline}
          onChange={(e) =>
            setFields((current) => ({ ...current, headline: e.target.value }))
          }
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
          value={fields.bio}
          onChange={(e) =>
            setFields((current) => ({ ...current, bio: e.target.value }))
          }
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
          value={fields.interests}
          onChange={(e) =>
            setFields((current) => ({ ...current, interests: e.target.value }))
          }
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
