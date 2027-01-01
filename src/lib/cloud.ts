import { getSupabase } from "./supabase"
import { draftStatus, type Draft, type DraftStatus } from "./drafts"

type DraftRow = {
  id: string
  title: string
  content: string
  status: string
  scheduled_at: string | null
  posted_at: string | null
  reminded_at: string | null
  updated_at: string
}

const toIso = (n?: number) => (typeof n === "number" ? new Date(n).toISOString() : null)
const toNum = (s: string | null) => (s ? new Date(s).getTime() : undefined)

/** Fetch the signed-in user's cloud drafts (newest first). Null on any failure — caller keeps local drafts. */
export async function pullDrafts(userId: string): Promise<Draft[] | null> {
  const sb = await getSupabase()
  if (!sb) return null
  const { data, error } = await sb
    .from("drafts")
    .select("id,title,content,status,scheduled_at,posted_at,reminded_at,updated_at")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(50)
  if (error || !data) return null
  return (data as DraftRow[]).map(r => ({
    id: r.id,
    title: r.title,
    content: r.content,
    status: (r.status as DraftStatus) ?? "draft",
    scheduledAt: toNum(r.scheduled_at),
    postedAt: toNum(r.posted_at),
    remindedAt: toNum(r.reminded_at),
    updatedAt: toNum(r.updated_at) ?? Date.now(),
  }))
}

/** Upsert all local drafts for the user (≤50 rows, debounced by caller). */
export async function pushDrafts(userId: string, drafts: Draft[]): Promise<boolean> {
  const sb = await getSupabase()
  if (!sb || drafts.length === 0) return false
  const rows = drafts.map(d => ({
    id: d.id,
    user_id: userId,
    title: d.title,
    content: d.content,
    status: draftStatus(d),
    scheduled_at: toIso(d.scheduledAt),
    posted_at: toIso(d.postedAt),
    reminded_at: toIso(d.remindedAt),
    updated_at: new Date(d.updatedAt).toISOString(),
  }))
  const { error } = await sb.from("drafts").upsert(rows, { onConflict: "user_id,id" })
  return !error
}

export async function deleteCloudDrafts(userId: string, ids: string[]): Promise<void> {
  if (ids.length === 0) return
  const sb = await getSupabase()
  if (!sb) return
  await sb.from("drafts").delete().eq("user_id", userId).in("id", ids)
}

export type CloudProfile = {
  name: string
  headline: string
  avatar: string
  linkedinUrl: string
}

/** Fetch the signed-in user's preview profile from Supabase (null if missing or offline). */
export async function pullProfile(userId: string): Promise<CloudProfile | null> {
  const sb = await getSupabase()
  if (!sb) return null
  const { data, error } = await sb
    .from("profiles")
    .select("name,headline,avatar_url,linkedin_url")
    .eq("user_id", userId)
    .maybeSingle()
  if (error || !data) return null
  return {
    name: data.name ?? "",
    headline: data.headline ?? "",
    avatar: data.avatar_url ?? "",
    linkedinUrl: data.linkedin_url ?? "",
  }
}

/** Upsert the signed-in user's preview profile to Supabase. */
export async function pushProfile(userId: string, profile: CloudProfile): Promise<boolean> {
  const sb = await getSupabase()
  if (!sb) return false
  const { error } = await sb.from("profiles").upsert(
    {
      user_id: userId,
      name: profile.name.slice(0, 120),
      headline: profile.headline.slice(0, 220),
      avatar_url: profile.avatar.slice(0, 500),
      linkedin_url: profile.linkedinUrl.slice(0, 300),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  )
  return !error
}
