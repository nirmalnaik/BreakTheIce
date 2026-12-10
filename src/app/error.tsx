"use client";

import Link from "next/link";
import { Brand } from "@/components/brand";

export default function ErrorPage({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <main className="page-loading">
      <Brand />
      <h1>Let’s try that hello again.</h1>
      <p>
        We couldn’t load this page. Check your connection and try once more.
      </p>
      <button className="button button-primary" onClick={retry}>
        Try again
      </button>
      <Link href="/?demo=1" className="text-action">
        Explore the demo
      </Link>
    </main>
  );
}
