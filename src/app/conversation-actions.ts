"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import type { ActionResult, ConnectionNote } from "@/lib/types";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function loadConnectionNote(
  connectionId: string,
): Promise<{ note?: ConnectionNote | null; error?: string }> {
  if (!uuid.test(connectionId)) return { error: "Invalid connection." };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Please sign in to open your private notes." };
  const { data, error } = await supabase
    .from("connection_notes")
    .select("*")
    .eq("owner_id", user.id)
    .eq("connection_id", connectionId)
    .maybeSingle();
  if (error)
    return {
      error:
        "Private notes are being set up. Apply the networking migration, then retry.",
    };
  return { note: data };
}

export async function saveConnectionNote(
  connectionId: string,
  form: FormData,
): Promise<ActionResult> {
  if (!uuid.test(connectionId)) return { error: "Invalid connection." };
  const notes = String(form.get("notes") ?? "").trim();
  const follow_up = String(form.get("follow_up") ?? "").trim();
  const met_in_person = form.get("met_in_person") === "on";
  const meaningful_conversation = form.get("meaningful_conversation") === "on";
  if (notes.length > 4000 || follow_up.length > 2000)
    return {
      error: "Keep notes under 4000 characters and follow-ups under 2000.",
    };
  if (meaningful_conversation && !met_in_person)
    return {
      error:
        "Mark this person as met in real life before recording a meaningful conversation.",
    };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to save your notes." };
  const { error } = await supabase
    .from("connection_notes")
    .upsert({
      owner_id: user.id,
      connection_id: connectionId,
      notes,
      follow_up,
      met_in_person,
      meaningful_conversation,
      updated_at: new Date().toISOString(),
    });
  if (error)
    return {
      error:
        "We couldn’t save your private notes. Check your connection and the networking migration.",
    };
  revalidatePath("/");
  return { success: "Saved, just for you." };
}
