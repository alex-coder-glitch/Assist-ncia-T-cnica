import { db } from "./index.ts";
import { users } from "./schema.ts";

export async function getOrCreateUser(
  uid: string,
  email: string,
  name?: string | null
) {
  try {
    const displayName = name?.trim() || email.split("@")[0] || "Usuário";
    const result = await db
      .insert(users)
      .values({ uid, email: email.toLowerCase(), name: displayName })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email: email.toLowerCase(), name: displayName },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error("Database user upsert failed:", error);
    throw new Error("Database query failed. Please try again later.", {
      cause: error,
    });
  }
}
