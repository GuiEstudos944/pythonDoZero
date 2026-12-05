import type { SupabaseClient } from "@supabase/supabase-js";
import type { CollectionKey, DataSnapshot, EntityOf, UserSettings } from "@/types";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  DEFAULT_SETTINGS,
  TABLES,
  createInitialSnapshot,
  emptyCollections,
  type DataAdapter,
} from "./adapter";

/**
 * Persistencia no Supabase (Postgres + RLS).
 * Todas as linhas sao gravadas com user_id = usuario autenticado.
 */
export class SupabaseAdapter implements DataAdapter {
  constructor(private readonly userId: string) {}

  private get client(): SupabaseClient {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) throw new Error("Supabase nao esta configurado.");
    return supabase;
  }

  private collectionKeys(): CollectionKey[] {
    return Object.keys(TABLES) as CollectionKey[];
  }

  async load(): Promise<DataSnapshot> {
    const supabase = this.client;
    const snapshot: DataSnapshot = {
      ...emptyCollections(),
      settings: { ...DEFAULT_SETTINGS },
    };

    await Promise.all(
      this.collectionKeys().map(async (key) => {
        const { data, error } = await supabase.from(TABLES[key]).select("*");
        if (error) throw new Error(`${TABLES[key]}: ${error.message}`);
        (snapshot[key] as unknown) = data ?? [];
      }),
    );

    const { data: settingsRow, error: settingsError } = await supabase
      .from("user_settings")
      .select("*")
      .eq("user_id", this.userId)
      .maybeSingle();

    if (settingsError) throw new Error(`user_settings: ${settingsError.message}`);

    if (settingsRow) {
      snapshot.settings = {
        weekly_goal_hours:
          settingsRow.weekly_goal_hours ?? DEFAULT_SETTINGS.weekly_goal_hours,
        display_name: settingsRow.display_name ?? null,
      };
    } else {
      const { error } = await supabase.from("user_settings").insert({
        user_id: this.userId,
        weekly_goal_hours: DEFAULT_SETTINGS.weekly_goal_hours,
        display_name: DEFAULT_SETTINGS.display_name,
      });
      if (error) throw new Error(`user_settings: ${error.message}`);
    }

    return snapshot;
  }

  async insert<K extends CollectionKey>(collection: K, row: EntityOf<K>): Promise<void> {
    const { error } = await this.client
      .from(TABLES[collection])
      .insert({ ...(row as unknown as Record<string, unknown>), user_id: this.userId });
    if (error) throw new Error(error.message);
  }

  async update<K extends CollectionKey>(
    collection: K,
    id: string,
    patch: Partial<EntityOf<K>>,
  ): Promise<void> {
    const { error } = await this.client
      .from(TABLES[collection])
      .update(patch as Record<string, unknown>)
      .eq("id", id);
    if (error) throw new Error(error.message);
  }

  async remove<K extends CollectionKey>(collection: K, id: string): Promise<void> {
    const { error } = await this.client.from(TABLES[collection]).delete().eq("id", id);
    if (error) throw new Error(error.message);
  }

  async saveSettings(settings: UserSettings): Promise<void> {
    const { error } = await this.client.from("user_settings").upsert(
      {
        user_id: this.userId,
        weekly_goal_hours: settings.weekly_goal_hours,
        display_name: settings.display_name,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );
    if (error) throw new Error(error.message);
  }

  async replaceAll(snapshot: DataSnapshot): Promise<void> {
    await this.clearCollections();
    const supabase = this.client;

    for (const key of this.collectionKeys()) {
      const rows = snapshot[key] as unknown as Array<Record<string, unknown>>;
      if (!rows || rows.length === 0) continue;
      const payload = rows.map((row) => ({ ...row, user_id: this.userId }));
      const { error } = await supabase.from(TABLES[key]).insert(payload);
      if (error) throw new Error(`${TABLES[key]}: ${error.message}`);
    }

    await this.saveSettings(snapshot.settings);
  }

  async clear(): Promise<void> {
    await this.replaceAll(createInitialSnapshot());
  }

  private async clearCollections(): Promise<void> {
    const supabase = this.client;
    await Promise.all(
      this.collectionKeys().map(async (key) => {
        const { error } = await supabase
          .from(TABLES[key])
          .delete()
          .eq("user_id", this.userId);
        if (error) throw new Error(`${TABLES[key]}: ${error.message}`);
      }),
    );
  }
}
