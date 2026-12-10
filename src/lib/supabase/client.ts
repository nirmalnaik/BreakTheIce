"use client";

import { createBrowserClient } from "@supabase/ssr";
import { supabaseConfig } from "./config";
import type { Database } from "@/lib/types";

export function createClient() {
  const config = supabaseConfig();
  if (!config)
    throw new Error(
      "Add the Supabase URL and publishable key to .env.local first.",
    );
  return createBrowserClient<Database>(config.url, config.key);
}
