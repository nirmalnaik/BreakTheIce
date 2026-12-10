import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, Heart } from "lucide-react";
import { Brand } from "@/components/brand";
import { HelloArt } from "@/components/event-art";
import { AuthForm } from "@/components/auth-form";
import { supabaseConfig } from "@/lib/supabase/config";

async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return <AuthForm configured={!!supabaseConfig()} error={error} />;
}

export default function LoginPage(props: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <main className="auth-shell">
      <section className="auth-story">
        <Brand />
        <div className="auth-story-body">
          <span className="eyebrow">A WARMER WAY TO NETWORK</span>
          <h2>
            Walk into your next
            <br />
            event with a little
            <br />
            <i>less “now what?”</i>
          </h2>
          <HelloArt />
          <p>
            <Heart size={18} /> One event. Three meaningful connections.
          </p>
        </div>
        <span className="auth-story-footer">
          Good people are closer than you think.
        </span>
      </section>
      <section className="auth-main">
        <Link href="/" className="back-link">
          <ArrowLeft size={16} /> Back to the gatherings
        </Link>
        <div className="auth-form-container">
          <Suspense fallback={<p>Getting your welcome ready…</p>}>
            <Login {...props} />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
