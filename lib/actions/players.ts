"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const nameSchema = z.string().trim().min(1).max(100);

/** Translation key for a failed insert or rename. */
function nameError(error: { code?: string; message: string }) {
  if (error.code === "23505") return "nameTaken";
  console.error("saving player failed:", error);
  return "saveFailed";
}

export async function createPlayer(formData: FormData): Promise<{ error?: string }> {
  const parsed = nameSchema.safeParse(formData.get("name"));
  if (!parsed.success) {
    return { error: "nameRequired" };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("players").insert({ name: parsed.data });

  if (error) {
    return { error: nameError(error) };
  }

  revalidatePath("/players");
  return {};
}

export async function renamePlayer(
  playerId: string,
  formData: FormData,
): Promise<{ error?: string }> {
  const parsed = nameSchema.safeParse(formData.get("name"));
  if (!parsed.success) {
    return { error: "nameRequired" };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("players").update({ name: parsed.data }).eq("id", playerId);

  if (error) {
    return { error: nameError(error) };
  }

  // The name shows up on nearly every page.
  revalidatePath("/", "layout");
  return {};
}

export async function setPlayerActive(playerId: string, isActive: boolean) {
  const supabase = await createClient();
  await supabase.from("players").update({ is_active: isActive }).eq("id", playerId);
  revalidatePath("/players");
}
