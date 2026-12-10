"use client";

import { useState } from "react";
import { GitBranch as Github } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function GitHubSignIn({ configured }: { configured: boolean }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function signIn() {
    setPending(true);
    setError("");
    try {
      const { error } = await createClient().auth.signInWithOAuth({
        provider: "github",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) throw error;
    } catch {
      setError("GitHub sign-in couldn’t start. Try again or use email below.");
      setPending(false);
    }
  }
  return (
    <div className="github-signin">
      <button
        type="button"
        className="button button-dark auth-submit"
        disabled={pending || !configured}
        onClick={signIn}
      >
        <Github size={18} />
        {pending ? "Opening GitHub…" : "Continue with GitHub"}
      </button>
      <p className="field-hint">
        Sign in first. You choose whether to import your public GitHub work.
      </p>
      {error && (
        <p className="form-message form-error" role="alert">
          {error}
        </p>
      )}
      <div className="auth-divider">or continue with email</div>
    </div>
  );
}
