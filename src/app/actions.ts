"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { supabaseConfig } from "@/lib/supabase/config";
import type { ActionResult } from "@/lib/types";
import { parseGitHubData } from "@/lib/github";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const value = (form: FormData, key: string) =>
  String(form.get(key) ?? "").trim();

export async function authenticate(
  _previous: ActionResult,
  form: FormData,
): Promise<ActionResult> {
  if (!supabaseConfig())
    return {
      error:
        "Connect Supabase first. You can explore demo mode in the meantime.",
    };
  const email = value(form, "email");
  const password = String(form.get("password") ?? "");
  const signup = value(form, "mode") === "signup";
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    password.length < 8 ||
    password.length > 128
  ) {
    return {
      error: "Enter a valid email and a password between 8 and 128 characters.",
    };
  }
  const supabase = await createClient();
  if (signup) {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) return { error: error.message };
    if (!data.session)
      return {
        success:
          "Check your inbox to confirm your email, then come back to sign in. If you already have an account, sign in below.",
      };
  } else {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error)
      return {
        error:
          "We couldn’t sign you in. Check your email and password, and confirm your email if you just joined.",
      };
  }
  revalidatePath("/", "layout");
  redirect("/onboarding");
}

export async function signOut() {
  if (supabaseConfig()) {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut();
    if (error) redirect("/login?error=signout");
  }
  revalidatePath("/", "layout");
  redirect("/");
}

export async function saveProfile(
  _previous: ActionResult,
  form: FormData,
): Promise<ActionResult> {
  if (!supabaseConfig()) return { error: "Supabase is not configured." };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Please sign in to save your profile." };
  const name = value(form, "name");
  const headline = value(form, "headline");
  const bio = value(form, "bio");
  const interests = value(form, "interests")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const networking_goals = form.getAll("goals").map(String);
  const allowedGoals = [
    "Find collaborators",
    "Meet my community",
    "Explore opportunities",
    "Share what I know",
    "Find a mentor",
    "Make new friends",
  ];
  if (
    !name ||
    name.length > 80 ||
    !headline ||
    headline.length > 160 ||
    bio.length > 1000 ||
    !interests.length ||
    interests.length > 12 ||
    interests.some((i) => i.length > 40) ||
    !networking_goals.length ||
    networking_goals.some((g) => !allowedGoals.includes(g))
  ) {
    return {
      error:
        "Add your name, headline, 1–12 interests (up to 40 characters each), and at least one networking goal.",
    };
  }
  let github_data;
  try {
    const raw = form.get("github_data");
    if (typeof raw === "string") github_data = parseGitHubData(raw);
  } catch {
    return {
      error: "Your GitHub import is invalid. Remove it or import again.",
    };
  }
  const { data, error } = await supabase
    .from("profiles")
    .update({
      name,
      headline,
      bio,
      interests,
      networking_goals,
      onboarded: true,
      ...(github_data !== undefined ? { github_data } : {}),
    })
    .eq("id", user.id)
    .select("id");
  if (error || !data?.length)
    return {
      error:
        "Your profile couldn’t be saved. Please try again and check that the database migration has been applied.",
    };
  revalidatePath("/", "layout");
  redirect("/");
}

export async function setAttendance(
  eventId: string,
  joined: boolean,
): Promise<ActionResult> {
  if (!uuid.test(eventId) || typeof joined !== "boolean")
    return { error: "This event is invalid." };
  if (!supabaseConfig()) return { error: "Supabase is not configured." };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to join an event." };
  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarded")
    .eq("id", user.id)
    .single();
  if (!profile?.onboarded)
    return { error: "Complete your profile before joining an event." };
  const result = joined
    ? await supabase
        .from("event_attendees")
        .insert({ event_id: eventId, profile_id: user.id })
    : await supabase
        .from("event_attendees")
        .delete()
        .eq("event_id", eventId)
        .eq("profile_id", user.id);
  if (result.error && result.error.code !== "23505")
    return { error: "We couldn’t update your RSVP. Please try again." };
  revalidatePath("/");
  return {
    success: joined
      ? "You’re on the list. Time to meet your people!"
      : "You’ve left this event.",
  };
}

export async function requestConnection(
  recipientId: string,
): Promise<ActionResult> {
  if (!uuid.test(recipientId) || !supabaseConfig())
    return { error: "This person is unavailable." };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to connect." };
  const { error } = await supabase
    .from("connections")
    .insert({ requester_id: user.id, recipient_id: recipientId });
  if (error)
    return {
      error:
        error.code === "23505"
          ? "A connection request already exists between you."
          : "Join a shared event before connecting with this person.",
    };
  revalidatePath("/");
  return { success: "Request sent. That’s the first hello taken care of." };
}

export async function respondToConnection(
  id: string,
  status: "accepted" | "declined",
): Promise<ActionResult> {
  if (
    !uuid.test(id) ||
    !["accepted", "declined"].includes(status) ||
    !supabaseConfig()
  )
    return { error: "Invalid request." };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Please sign in." };
  const { data, error } = await supabase
    .from("connections")
    .update({ status })
    .eq("id", id)
    .eq("recipient_id", user.id)
    .eq("status", "pending")
    .select("id");
  if (error || !data?.length)
    return {
      error:
        "This request couldn’t be updated. It may have already been answered.",
    };
  revalidatePath("/");
  return {
    success:
      status === "accepted"
        ? "You’re connected. Say hello at the event!"
        : "Request declined.",
  };
}
