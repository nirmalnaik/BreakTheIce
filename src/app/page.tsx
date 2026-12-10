import { Suspense } from "react";
import { io } from "next/cache";
import { Dashboard } from "@/components/dashboard";
import { getDashboard } from "@/lib/data";
import { getDemoData } from "@/lib/demo";
import { Brand } from "@/components/brand";

async function Community({
  searchParams,
}: {
  searchParams: Promise<{ demo?: string }>;
}) {
  // Partial prefetching can resolve searchParams/cookies before a real request.
  // Keep current dates and personalized data out of every prerender.
  await io();
  const demo = (await searchParams).demo === "1";
  const data = demo ? getDemoData() : await getDashboard();
  return <Dashboard data={data} demo={demo} />;
}

export default function Home(props: {
  searchParams: Promise<{ demo?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="page-loading">
          <Brand />
          <p>Good connections are on their way…</p>
        </div>
      }
    >
      <Community {...props} />
    </Suspense>
  );
}
