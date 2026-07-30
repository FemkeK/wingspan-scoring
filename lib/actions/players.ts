"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const nameSchema = z.string().trim().min(1).max(100);

export async function createPlayer(formData: FormData): Promise<{ error?: string }> {
  const parsed = nameSchema.safeParse(formData.get("name"));
  if (!parsed.success) {
    return { error: "nameRequired" };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("players").insert({ name: parsed.data });

  if (error) {
    return { error: error.code === "23505" ? "nameTaken" : error.message };
  }

  revalidatePath("/players");
  return {};
}

export async function setPlayerActive(playerId: string, isActive: boolean) {
  const supabase = await createClient();
  await supabase.from("players").update({ is_active: isActive }).eq("id", playerId);
  revalidatePath("/players");
}
