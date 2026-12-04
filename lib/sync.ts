import { supabase } from "./supabase";
import { mergeData, normalize, signature, type AppData } from "./model";

// مزامنة بتزامن تفاؤلي: اسحب → ادمج (اتحاد السجلات الثابتة، الأحدث للباقي) → ارفع بشرط تطابق النسخة.
export async function syncWithCloud(userId: string, local: AppData): Promise<AppData> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const { data: row, error } = await supabase.from("user_data").select("data,version").eq("user_id", userId).maybeSingle();
    if (error) throw error;
    if (!row) {
      const { error: e2 } = await supabase.from("user_data").insert({ user_id: userId, data: local, version: 1 });
      if (!e2) return local;
      if (e2.code === "23505") continue; // جهاز آخر أنشأ الصف للتو
      throw e2;
    }
    const remote = normalize(row.data);
    const merged = mergeData(local, remote);
    if (signature(merged) === signature(remote)) return merged;
    const { data: upd, error: e3 } = await supabase
      .from("user_data").update({ data: merged, version: (row.version as number) + 1 })
      .eq("user_id", userId).eq("version", row.version).select("version");
    if (e3) throw e3;
    if (upd && upd.length === 1) return merged;
  }
  throw new Error("تعارض متكرر في النسخة — أعد المحاولة.");
}

export async function deleteCloudData(userId: string): Promise<void> {
  const { error } = await supabase.from("user_data").delete().eq("user_id", userId);
  if (error) throw error;
}
