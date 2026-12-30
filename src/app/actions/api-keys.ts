"use server";

import { revalidatePath } from "next/cache";
import {
  MAX_KEYS,
  addApiKey,
  isKeyTableMissing,
  listApiKeys,
  removeApiKey,
} from "@/lib/api-keys";
import { requireAuth } from "@/lib/permissions";

export type ApiKeyFormState = {
  error?: string;
  /** The new key. Shown once and never stored in readable form. */
  key?: string;
};

export async function createApiKey(
  _prev: ApiKeyFormState,
  formData: FormData
): Promise<ApiKeyFormState> {
  const session = await requireAuth();
  const name = formData.get("name")?.toString().trim() ?? "";
  if (!name) return { error: "Enter a name for the key." };
  if (name.length > 60) return { error: "Use 60 characters or fewer for the name." };

  try {
    const keys = await listApiKeys(session.user.id);
    if (keys.length >= MAX_KEYS) {
      return { error: `You can have up to ${MAX_KEYS} keys. Delete one you no longer use.` };
    }
    const key = await addApiKey(session.user.id, name);
    revalidatePath("/connect-ai");
    return { key };
  } catch (error) {
    console.error(error);
    return {
      error: isKeyTableMissing(error)
        ? 'Not created: the "ApiKey" table has to be added in Supabase first.'
        : "Could not create the key. Please try again.",
    };
  }
}

export async function deleteApiKey(id: string): Promise<{ error?: string }> {
  const session = await requireAuth();
  try {
    await removeApiKey(session.user.id, id);
  } catch (error) {
    console.error(error);
    return { error: "Could not delete the key. Please try again." };
  }
  revalidatePath("/connect-ai");
  return {};
}
