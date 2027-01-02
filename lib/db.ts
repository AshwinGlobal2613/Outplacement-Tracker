import { supabase } from "./supabase";
import {
  Candidate,
  User,
  Transition,
  Company,
  Headhunter,
  Notification,
  ActivityLog,
  Lists,
  PasswordResetToken,
  Resource,
  MemberEarning,
} from "./types";

// ─── Mappers: DB row (snake_case) → TypeScript type (camelCase) ───────────────

function toUser(r: Record<string, unknown>): User {
  return {
    id: r.id as string,
    name: r.name as string,
    email: r.email as string,
    phone: (r.phone as string) ?? "",
    password: r.password as string,
    role: r.role as User["role"],
    clientCompany: (r.client_company as string) ?? undefined,
    candidateId: (r.candidate_id as string) ?? undefined,
    additionalEmails: (r.additional_emails as string[]) ?? [],
    disabled: r.disabled as boolean,
    mustChangePassword: (r.must_change_password as boolean) ?? false,
    createdAt: r.created_at as string,
    lastLoginAt: (r.last_login_at as string) ?? undefined,
    profile: (r.profile as User["profile"]) ?? {},
    notificationPreferences: (r.notification_preferences as User["notificationPreferences"]) ?? undefined,
  };
}

function toCandidate(r: Record<string, unknown>): Candidate {
  return {
    id: r.id as string,
    status: r.status as Candidate["status"],
    partner: (r.partner as string) ?? "",
    clientName: (r.client_name as string) ?? "",
    candidateName: (r.candidate_name as string) ?? "",
    levelOfSupport: r.level_of_support as Candidate["levelOfSupport"],
    leadCoach: (r.lead_coach as string) ?? "",
    leadCoachIds: Array.isArray(r.lead_coach_ids) ? (r.lead_coach_ids as string[]) : [],
    supportIds: Array.isArray(r.support_ids) ? (r.support_ids as string[]) : [],
    support: (r.support as string) ?? "",
    email: (r.email as string) ?? "",
    whatsapp: (r.whatsapp as string) ?? "",
    linkedin: (r.linkedin as string) ?? "",
    duration: (r.duration as string) ?? "",
    dateStarted: (r.date_started as string) ?? null,
    endDate: (r.end_date as string) ?? null,
    sessionsCompleted: (r.sessions_completed as number) ?? 0,
    notes: (r.notes as string) ?? "",
    discStyle: (r.disc_style as string) ?? "",
    jobStatus: (r.job_status as string) ?? null,
    newCompany: (r.new_company as string) ?? null,
    newPlacement: (r.new_placement as string) ?? null,
    position: (r.position as string) ?? null,
    sector: (r.sector as string) ?? null,
    oldPlacement: (r.old_placement as string) ?? null,
    progress: (r.progress as Candidate["progress"]) ?? {
      introductorySession: false,
      cvSessions: false,
      linkedinProfile: false,
      profiling: false,
      networkingPersonalBranding: false,
    },
    activities: (r.activities as Candidate["activities"]) ?? [],
    sessions: (r.sessions as Candidate["sessions"]) ?? [],
    folders: (r.folders as Candidate["folders"]) ?? [],
    documents: (r.documents as Candidate["documents"]) ?? [],
    candidateResources: (r.candidate_resources as Candidate["candidateResources"]) ?? [],
    discDone: (r.disc_done as Candidate["discDone"]) ?? "Not Done",
    invoiceStatus: (r.invoice_status as Candidate["invoiceStatus"]) ?? "Not Raised",
    invoiceDate: r.invoice_date ? String(r.invoice_date).slice(0, 10) : null,
    invoiceUpdates: (r.invoice_updates as Candidate["invoiceUpdates"]) ?? [],
    costingStatus: (r.costing_status as Candidate["costingStatus"]) ?? "Not Done",
    budget: (r.budget as number) ?? null,
    budgetCurrency: (r.budget_currency as string) ?? "AED",
    adminNotes: (r.admin_notes as string) ?? "",
    goals: (r.goals as Candidate["goals"]) ?? [],
    cvProfile: (r.cv_profile as Candidate["cvProfile"]) ?? undefined,
    cvProfiles: (r.cv_profiles as Candidate["cvProfiles"]) ?? [],
    createdAt: r.created_at as string,
    updatedAt: (r.updated_at as string) ?? new Date().toISOString(),
    updatedBy: (r.updated_by as string) ?? null,
  };
}

function toTransition(r: Record<string, unknown>): Transition {
  return {
    id: r.id as string,
    year: (r.year as string) ?? "",
    candidateName: (r.candidate_name as string) ?? "",
    clientName: (r.client_name as string) ?? "",
    leadOwner: (r.lead_owner as string) ?? "",
    consultantInCharge: (r.consultant_in_charge as string) ?? "",
    supports: (r.supports as string) ?? "",
    oldJob: (r.old_job as string) ?? "",
    newPlacement: (r.new_placement as string) ?? "",
    newJobTitle: (r.new_job_title as string) ?? "",
    email: (r.email as string) ?? "",
    phone: (r.phone as string) ?? "",
  };
}

function toCompany(r: Record<string, unknown>): Company {
  return {
    id: r.id as string,
    companyName: (r.company_name as string) ?? "",
    industry: (r.industry as string) ?? "",
    website: (r.website as string) ?? "",
    pointOfContact: (r.point_of_contact as string) ?? "",
    pocLinkedin: (r.poc_linkedin as string) ?? "",
    pocLocation: (r.poc_location as string) ?? "",
    notes: (r.notes as string) ?? "",
  };
}

function toHeadhunter(r: Record<string, unknown>): Headhunter {
  return {
    id: r.id as string,
    name: (r.name as string) ?? "",
    type: (r.type as Headhunter["type"]) ?? "Recruiter",
    specialization: (r.specialization as string) ?? "",
    linkedin: (r.linkedin as string) ?? "",
    email: (r.email as string) ?? "",
    location: (r.location as string) ?? "",
    notes: (r.notes as string) ?? "",
  };
}

function toNotification(r: Record<string, unknown>): Notification {
  return {
    id: r.id as string,
    userId: r.user_id as string,
    message: (r.message as string) ?? "",
    link: (r.link as string) ?? "",
    read: (r.read as boolean) ?? false,
    createdAt: r.created_at as string,
  };
}

function toActivityLog(r: Record<string, unknown>): ActivityLog {
  return {
    id: r.id as string,
    userId: r.user_id as string,
    userName: (r.user_name as string) ?? "",
    action: (r.action as string) ?? "",
    entityType: (r.entity_type as string) ?? "",
    entityId: (r.entity_id as string) ?? "",
    entityName: (r.entity_name as string) ?? "",
    createdAt: r.created_at as string,
  };
}

function toResetToken(r: Record<string, unknown>): PasswordResetToken {
  return {
    id: r.id as string,
    userId: r.user_id as string,
    token: r.token as string,
    expiresAt: r.expires_at as string,
    used: r.used as boolean,
  };
}

// ─── Users ────────────────────────────────────────────────────────────────────

export async function getUsers(): Promise<User[]> {
  const { data, error } = await supabase.from("users").select("*").order("created_at");
  if (error) throw error;
  return (data ?? []).map((r) => toUser(r as Record<string, unknown>));
}

export async function getUserById(id: string): Promise<User | undefined> {
  const { data, error } = await supabase.from("users").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? toUser(data as Record<string, unknown>) : undefined;
}

export async function getUserByEmail(email: string): Promise<User | undefined> {
  const { data, error } = await supabase
    .from("users")
    .select("*")
    .eq("email", email)
    .maybeSingle();
  if (error) throw error;
  return data ? toUser(data as Record<string, unknown>) : undefined;
}

export async function createUser(user: User): Promise<User> {
  const { data, error } = await supabase
    .from("users")
    .insert({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone ?? "",
      password: user.password,
      role: user.role,
      client_company: user.clientCompany ?? null,
      candidate_id: user.candidateId ?? null,
      additional_emails: user.additionalEmails ?? [],
      disabled: user.disabled,
      must_change_password: user.mustChangePassword ?? false,
      created_at: user.createdAt,
      last_login_at: user.lastLoginAt ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return toUser(data as Record<string, unknown>);
}

export async function updateUser(id: string, updates: Partial<User>): Promise<User | null> {
  const dbUpdates: Record<string, unknown> = {};
  if (updates.name !== undefined) dbUpdates.name = updates.name;
  if (updates.email !== undefined) dbUpdates.email = updates.email;
  if (updates.phone !== undefined) dbUpdates.phone = updates.phone;
  if (updates.password !== undefined) dbUpdates.password = updates.password;
  if (updates.role !== undefined) dbUpdates.role = updates.role;
  if (updates.clientCompany !== undefined) dbUpdates.client_company = updates.clientCompany ?? null;
  if (updates.candidateId !== undefined) dbUpdates.candidate_id = updates.candidateId ?? null;
  if (updates.additionalEmails !== undefined) dbUpdates.additional_emails = updates.additionalEmails;
  if (updates.disabled !== undefined) dbUpdates.disabled = updates.disabled;
  if (updates.mustChangePassword !== undefined) dbUpdates.must_change_password = updates.mustChangePassword;
  if (updates.lastLoginAt !== undefined) dbUpdates.last_login_at = updates.lastLoginAt;
  if (updates.profile !== undefined) dbUpdates.profile = updates.profile;
  if (updates.notificationPreferences !== undefined) dbUpdates.notification_preferences = updates.notificationPreferences;

  const { data, error } = await supabase
    .from("users")
    .update(dbUpdates)
    .eq("id", id)
    .select()
    .maybeSingle();
  if (error) throw new Error(error.message ?? JSON.stringify(error));
  return data ? toUser(data as Record<string, unknown>) : null;
}

export async function deleteUser(id: string): Promise<boolean> {
  const { error, count } = await supabase
    .from("users")
    .delete({ count: "exact" })
    .eq("id", id);
  if (error) throw error;
  return (count ?? 0) > 0;
}

// ─── Reset Tokens ─────────────────────────────────────────────────────────────

export async function createResetToken(token: PasswordResetToken): Promise<void> {
  // Invalidate existing unused tokens for this user
  await supabase
    .from("reset_tokens")
    .update({ used: true })
    .eq("user_id", token.userId)
    .eq("used", false);

  const { error } = await supabase.from("reset_tokens").insert({
    id: token.id,
    user_id: token.userId,
    token: token.token,
    expires_at: token.expiresAt,
    used: token.used,
  });
  if (error) throw error;
}

export async function getResetToken(token: string): Promise<PasswordResetToken | undefined> {
  const { data, error } = await supabase
    .from("reset_tokens")
    .select("*")
    .eq("token", token)
    .maybeSingle();
  if (error) throw error;
  return data ? toResetToken(data as Record<string, unknown>) : undefined;
}

export async function markResetTokenUsed(tokenId: string): Promise<void> {
  const { error } = await supabase
    .from("reset_tokens")
    .update({ used: true })
    .eq("id", tokenId);
  if (error) throw error;
}

// ─── Candidates ───────────────────────────────────────────────────────────────

export async function getCandidates(): Promise<Candidate[]> {
  const { data, error } = await supabase
    .from("candidates")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((r) => toCandidate(r as Record<string, unknown>));
}

export async function getCandidateById(id: string): Promise<Candidate | undefined> {
  const { data, error } = await supabase
    .from("candidates")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data ? toCandidate(data as Record<string, unknown>) : undefined;
}

// PostgREST / Postgres errors for a column that does not exist (migration not run yet)
function isMissingColumn(err: { code?: string; message?: string }): boolean {
  return err.code === "42703" || err.code === "PGRST204" || /column .* does not exist|could not find the .* column/i.test(err.message ?? "");
}

export async function createCandidate(candidate: Candidate): Promise<Candidate> {
  const row = {
      id: candidate.id,
      status: candidate.status,
      partner: candidate.partner,
      client_name: candidate.clientName,
      candidate_name: candidate.candidateName,
      level_of_support: candidate.levelOfSupport,
      lead_coach: candidate.leadCoach,
      support: candidate.support,
      email: candidate.email,
      whatsapp: candidate.whatsapp,
      linkedin: candidate.linkedin,
      duration: candidate.duration,
      date_started: candidate.dateStarted,
      end_date: candidate.endDate,
      sessions_completed: candidate.sessionsCompleted,
      notes: candidate.notes,
      disc_style: candidate.discStyle,
      job_status: candidate.jobStatus,
      new_company: candidate.newCompany,
      new_placement: candidate.newPlacement,
      position: candidate.position,
      sector: candidate.sector,
      old_placement: candidate.oldPlacement,
      progress: candidate.progress,
      activities: candidate.activities,
      disc_done: candidate.discDone,
      invoice_status: candidate.invoiceStatus,
      costing_status: candidate.costingStatus,
      budget: candidate.budget ?? null,
      budget_currency: candidate.budgetCurrency ?? "AED",
      admin_notes: candidate.adminNotes ?? "",
      created_at: candidate.createdAt,
      updated_at: candidate.updatedAt,
      updated_by: candidate.updatedBy,
  };
  let { data, error } = await supabase
    .from("candidates")
    .insert({ ...row, lead_coach_ids: candidate.leadCoachIds ?? [], support_ids: candidate.supportIds ?? [] })
    .select()
    .single();
  if (error && isMissingColumn(error)) {
    console.warn("[db] candidates.lead_coach_ids/support_ids missing; run data/migrations/20270104_candidates_assigned_staff_ids.sql");
    ({ data, error } = await supabase.from("candidates").insert(row).select().single());
  }
  if (error) throw error;
  return toCandidate(data as Record<string, unknown>);
}

export async function updateCandidate(
  id: string,
  updates: Partial<Candidate>
): Promise<Candidate | null> {
  const dbUpdates: Record<string, unknown> = { updated_at: new Date().toISOString() };

  if (updates.status !== undefined) dbUpdates.status = updates.status;
  if (updates.partner !== undefined) dbUpdates.partner = updates.partner;
  if (updates.clientName !== undefined) dbUpdates.client_name = updates.clientName;
  if (updates.candidateName !== undefined) dbUpdates.candidate_name = updates.candidateName;
  if (updates.levelOfSupport !== undefined) dbUpdates.level_of_support = updates.levelOfSupport;
  if (updates.leadCoach !== undefined) dbUpdates.lead_coach = updates.leadCoach;
  if (updates.support !== undefined) dbUpdates.support = updates.support;
  if (updates.leadCoachIds !== undefined) dbUpdates.lead_coach_ids = updates.leadCoachIds;
  if (updates.supportIds !== undefined) dbUpdates.support_ids = updates.supportIds;
  if (updates.email !== undefined) dbUpdates.email = updates.email;
  if (updates.whatsapp !== undefined) dbUpdates.whatsapp = updates.whatsapp;
  if (updates.linkedin !== undefined) dbUpdates.linkedin = updates.linkedin;
  if (updates.duration !== undefined) dbUpdates.duration = updates.duration;
  if (updates.dateStarted !== undefined) dbUpdates.date_started = updates.dateStarted;
  if (updates.endDate !== undefined) dbUpdates.end_date = updates.endDate;
  if (updates.sessionsCompleted !== undefined)
    dbUpdates.sessions_completed = updates.sessionsCompleted;
  if (updates.notes !== undefined) dbUpdates.notes = updates.notes;
  if (updates.discStyle !== undefined) dbUpdates.disc_style = updates.discStyle;
  if (updates.jobStatus !== undefined) dbUpdates.job_status = updates.jobStatus;
  if (updates.newCompany !== undefined) dbUpdates.new_company = updates.newCompany;
  if (updates.newPlacement !== undefined) dbUpdates.new_placement = updates.newPlacement;
  if (updates.position !== undefined) dbUpdates.position = updates.position;
  if (updates.sector !== undefined) dbUpdates.sector = updates.sector;
  if (updates.oldPlacement !== undefined) dbUpdates.old_placement = updates.oldPlacement;
  if (updates.progress !== undefined) dbUpdates.progress = updates.progress;
  if (updates.activities !== undefined) dbUpdates.activities = updates.activities;
  if (updates.sessions !== undefined) dbUpdates.sessions = updates.sessions;
  if (updates.folders !== undefined) dbUpdates.folders = updates.folders;
  if (updates.documents !== undefined) dbUpdates.documents = updates.documents;
  if (updates.discDone !== undefined) dbUpdates.disc_done = updates.discDone;
  if (updates.invoiceStatus !== undefined) dbUpdates.invoice_status = updates.invoiceStatus;
  if (updates.invoiceDate !== undefined) dbUpdates.invoice_date = updates.invoiceDate;
  if (updates.invoiceUpdates !== undefined) dbUpdates.invoice_updates = updates.invoiceUpdates;
  if (updates.costingStatus !== undefined) dbUpdates.costing_status = updates.costingStatus;
  if (updates.budget !== undefined) dbUpdates.budget = updates.budget;
  if (updates.budgetCurrency !== undefined) dbUpdates.budget_currency = updates.budgetCurrency;
  if (updates.adminNotes !== undefined) dbUpdates.admin_notes = updates.adminNotes;
  if (updates.candidateResources !== undefined) dbUpdates.candidate_resources = updates.candidateResources;
  if (updates.goals !== undefined) dbUpdates.goals = updates.goals;
  if (updates.cvProfile !== undefined) dbUpdates.cv_profile = updates.cvProfile;
  if (updates.cvProfiles !== undefined) dbUpdates.cv_profiles = updates.cvProfiles;
  if (updates.updatedBy !== undefined) dbUpdates.updated_by = updates.updatedBy;

  let { data, error } = await supabase
    .from("candidates")
    .update(dbUpdates)
    .eq("id", id)
    .select()
    .maybeSingle();
  if (error && isMissingColumn(error) && ("lead_coach_ids" in dbUpdates || "support_ids" in dbUpdates)) {
    // The staff-id migration has not been run yet: save everything else
    console.warn("[db] candidates.lead_coach_ids/support_ids missing; run data/migrations/20270104_candidates_assigned_staff_ids.sql");
    delete dbUpdates.lead_coach_ids;
    delete dbUpdates.support_ids;
    ({ data, error } = await supabase.from("candidates").update(dbUpdates).eq("id", id).select().maybeSingle());
  }
  if (error) throw error;
  return data ? toCandidate(data as Record<string, unknown>) : null;
}

export async function deleteCandidate(id: string): Promise<boolean> {
  const { error, count } = await supabase
    .from("candidates")
    .delete({ count: "exact" })
    .eq("id", id);
  if (error) throw error;
  return (count ?? 0) > 0;
}

// ─── Transitions ──────────────────────────────────────────────────────────────

export async function getTransitions(): Promise<Transition[]> {
  const { data, error } = await supabase
    .from("transitions")
    .select("*")
    .order("year", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((r) => toTransition(r as Record<string, unknown>));
}

export async function createTransition(transition: Transition): Promise<Transition> {
  const { data, error } = await supabase
    .from("transitions")
    .insert({
      id: transition.id,
      year: transition.year,
      candidate_name: transition.candidateName,
      client_name: transition.clientName,
      lead_owner: transition.leadOwner,
      consultant_in_charge: transition.consultantInCharge,
      supports: transition.supports,
      old_job: transition.oldJob,
      new_placement: transition.newPlacement,
      new_job_title: transition.newJobTitle,
      email: transition.email,
      phone: transition.phone,
    })
    .select()
    .single();
  if (error) throw error;
  return toTransition(data as Record<string, unknown>);
}

export async function updateTransition(
  id: string,
  updates: Partial<Transition>
): Promise<Transition | null> {
  const dbUpdates: Record<string, unknown> = {};
  if (updates.year !== undefined) dbUpdates.year = updates.year;
  if (updates.candidateName !== undefined) dbUpdates.candidate_name = updates.candidateName;
  if (updates.clientName !== undefined) dbUpdates.client_name = updates.clientName;
  if (updates.leadOwner !== undefined) dbUpdates.lead_owner = updates.leadOwner;
  if (updates.consultantInCharge !== undefined)
    dbUpdates.consultant_in_charge = updates.consultantInCharge;
  if (updates.supports !== undefined) dbUpdates.supports = updates.supports;
  if (updates.oldJob !== undefined) dbUpdates.old_job = updates.oldJob;
  if (updates.newPlacement !== undefined) dbUpdates.new_placement = updates.newPlacement;
  if (updates.newJobTitle !== undefined) dbUpdates.new_job_title = updates.newJobTitle;
  if (updates.email !== undefined) dbUpdates.email = updates.email;
  if (updates.phone !== undefined) dbUpdates.phone = updates.phone;

  const { data, error } = await supabase
    .from("transitions")
    .update(dbUpdates)
    .eq("id", id)
    .select()
    .maybeSingle();
  if (error) throw error;
  return data ? toTransition(data as Record<string, unknown>) : null;
}

export async function deleteTransition(id: string): Promise<boolean> {
  const { error, count } = await supabase
    .from("transitions")
    .delete({ count: "exact" })
    .eq("id", id);
  if (error) throw error;
  return (count ?? 0) > 0;
}

// ─── Companies ────────────────────────────────────────────────────────────────

export async function getCompanies(): Promise<Company[]> {
  const { data, error } = await supabase.from("companies").select("*").order("company_name");
  if (error) throw error;
  return (data ?? []).map((r) => toCompany(r as Record<string, unknown>));
}

export async function createCompany(company: Company): Promise<Company> {
  const { data, error } = await supabase
    .from("companies")
    .insert({
      id: company.id,
      company_name: company.companyName,
      industry: company.industry,
      website: company.website,
      point_of_contact: company.pointOfContact,
      poc_linkedin: company.pocLinkedin,
      poc_location: company.pocLocation,
      notes: company.notes,
    })
    .select()
    .single();
  if (error) throw error;
  return toCompany(data as Record<string, unknown>);
}

export async function updateCompany(id: string, updates: Partial<Company>): Promise<Company | null> {
  const dbUpdates: Record<string, unknown> = {};
  if (updates.companyName !== undefined) dbUpdates.company_name = updates.companyName;
  if (updates.industry !== undefined) dbUpdates.industry = updates.industry;
  if (updates.website !== undefined) dbUpdates.website = updates.website;
  if (updates.pointOfContact !== undefined) dbUpdates.point_of_contact = updates.pointOfContact;
  if (updates.pocLinkedin !== undefined) dbUpdates.poc_linkedin = updates.pocLinkedin;
  if (updates.pocLocation !== undefined) dbUpdates.poc_location = updates.pocLocation;
  if (updates.notes !== undefined) dbUpdates.notes = updates.notes;

  const { data, error } = await supabase
    .from("companies")
    .update(dbUpdates)
    .eq("id", id)
    .select()
    .maybeSingle();
  if (error) throw error;
  return data ? toCompany(data as Record<string, unknown>) : null;
}

export async function deleteCompany(id: string): Promise<boolean> {
  const { error, count } = await supabase
    .from("companies")
    .delete({ count: "exact" })
    .eq("id", id);
  if (error) throw error;
  return (count ?? 0) > 0;
}

// ─── Headhunters ──────────────────────────────────────────────────────────────

export async function getHeadhunters(): Promise<Headhunter[]> {
  const { data, error } = await supabase.from("headhunters").select("*").order("name");
  if (error) throw error;
  return (data ?? []).map((r) => toHeadhunter(r as Record<string, unknown>));
}

export async function createHeadhunter(hh: Headhunter): Promise<Headhunter> {
  const { data, error } = await supabase
    .from("headhunters")
    .insert({
      id: hh.id,
      name: hh.name,
      type: hh.type,
      specialization: hh.specialization,
      linkedin: hh.linkedin,
      email: hh.email,
      location: hh.location,
      notes: hh.notes,
    })
    .select()
    .single();
  if (error) throw error;
  return toHeadhunter(data as Record<string, unknown>);
}

export async function updateHeadhunter(
  id: string,
  updates: Partial<Headhunter>
): Promise<Headhunter | null> {
  const dbUpdates: Record<string, unknown> = {};
  if (updates.name !== undefined) dbUpdates.name = updates.name;
  if (updates.type !== undefined) dbUpdates.type = updates.type;
  if (updates.specialization !== undefined) dbUpdates.specialization = updates.specialization;
  if (updates.linkedin !== undefined) dbUpdates.linkedin = updates.linkedin;
  if (updates.email !== undefined) dbUpdates.email = updates.email;
  if (updates.location !== undefined) dbUpdates.location = updates.location;
  if (updates.notes !== undefined) dbUpdates.notes = updates.notes;

  const { data, error } = await supabase
    .from("headhunters")
    .update(dbUpdates)
    .eq("id", id)
    .select()
    .maybeSingle();
  if (error) throw error;
  return data ? toHeadhunter(data as Record<string, unknown>) : null;
}

export async function deleteHeadhunter(id: string): Promise<boolean> {
  const { error, count } = await supabase
    .from("headhunters")
    .delete({ count: "exact" })
    .eq("id", id);
  if (error) throw error;
  return (count ?? 0) > 0;
}

// ─── Notifications ────────────────────────────────────────────────────────────

export async function getNotificationsForUser(userId: string): Promise<Notification[]> {
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((r) => toNotification(r as Record<string, unknown>));
}

export async function createNotificationForUser(
  userId: string,
  message: string,
  link: string
): Promise<void> {
  const { error } = await supabase.from("notifications").insert({
    id: `notif_${Date.now()}_${userId.slice(-6)}`,
    user_id: userId,
    message,
    link,
    read: false,
    created_at: new Date().toISOString(),
  });
  if (error) throw error;
}

export async function createNotificationsForAllUsers(
  excludeUserId: string,
  message: string,
  link: string
): Promise<void> {
  // Fetch all non-excluded users
  const { data: users, error: userError } = await supabase
    .from("users")
    .select("id")
    .neq("id", excludeUserId);
  if (userError) throw userError;

  if (!users || users.length === 0) return;

  const now = new Date().toISOString();
  const notifs = users.map((u) => ({
    id: `notif_${Date.now()}_${u.id}`,
    user_id: u.id,
    message,
    link,
    read: false,
    created_at: now,
  }));

  const { error } = await supabase.from("notifications").insert(notifs);
  if (error) throw error;
}

export async function markNotificationsRead(userId: string): Promise<void> {
  const { error } = await supabase
    .from("notifications")
    .update({ read: true })
    .eq("user_id", userId)
    .eq("read", false);
  if (error) throw error;
}

// ─── Lists (dropdown options) ─────────────────────────────────────────────────

export async function getLists(): Promise<Lists> {
  const { data, error } = await supabase.from("lists").select("*").eq("id", 1).maybeSingle();
  if (error) throw error;
  if (!data) return { partners: [], clients: [], coaches: [], supports: [] };
  return {
    partners: (data.partners as string[]) ?? [],
    clients: (data.clients as string[]) ?? [],
    coaches: (data.coaches as string[]) ?? [],
    supports: (data.supports as string[]) ?? [],
  };
}

export async function addToList(key: keyof Lists, value: string): Promise<void> {
  const lists = await getLists();
  if (!lists[key].includes(value)) {
    lists[key] = [...lists[key], value];
    const { error } = await supabase
      .from("lists")
      .upsert({ id: 1, [key]: lists[key] }, { onConflict: "id" });
    if (error) throw error;
  }
}

export async function removeFromList(key: keyof Lists, value: string): Promise<void> {
  const lists = await getLists();
  lists[key] = lists[key].filter((v) => v !== value);
  const { error } = await supabase
    .from("lists")
    .upsert({ id: 1, [key]: lists[key] }, { onConflict: "id" });
  if (error) throw error;
}

// ─── Activity Log ─────────────────────────────────────────────────────────────

export async function getActivityLog(): Promise<ActivityLog[]> {
  const { data, error } = await supabase
    .from("activity_log")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  return (data ?? []).map((r) => toActivityLog(r as Record<string, unknown>));
}

export async function getActivityLogForCandidate(candidateId: string): Promise<ActivityLog[]> {
  const { data, error } = await supabase
    .from("activity_log")
    .select("*")
    .eq("entity_id", candidateId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data ?? []).map((r) => toActivityLog(r as Record<string, unknown>));
}

export async function addActivityLog(entry: ActivityLog): Promise<void> {
  const { error } = await supabase.from("activity_log").insert({
    id: entry.id,
    user_id: entry.userId,
    user_name: entry.userName,
    action: entry.action,
    entity_type: entry.entityType,
    entity_id: entry.entityId,
    entity_name: entry.entityName,
    created_at: entry.createdAt,
  });
  if (error) throw error;
}

// ─── Zoom OAuth Tokens ─────────────────────────────────────────────────────────

export interface ZoomTokens {
  userId: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
}

export async function getZoomTokens(userId: string): Promise<ZoomTokens | null> {
  const { data } = await supabase
    .from("zoom_tokens")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (!data) return null;
  return {
    userId: data.user_id as string,
    accessToken: data.access_token as string,
    refreshToken: data.refresh_token as string,
    expiresAt: data.expires_at as string,
  };
}

export async function saveZoomTokens(tokens: ZoomTokens): Promise<void> {
  const { error } = await supabase.from("zoom_tokens").upsert({
    user_id: tokens.userId,
    access_token: tokens.accessToken,
    refresh_token: tokens.refreshToken,
    expires_at: tokens.expiresAt,
  }, { onConflict: "user_id" });
  if (error) throw error;
}

export async function deleteZoomTokens(userId: string): Promise<void> {
  await supabase.from("zoom_tokens").delete().eq("user_id", userId);
}

// ─── Resources ────────────────────────────────────────────────────────────────

function toResource(r: Record<string, unknown>): Resource {
  return {
    id: r.id as string,
    title: r.title as string,
    description: (r.description as string) ?? "",
    category: r.category as Resource["category"],
    content: (r.content as string) ?? "",
    type: r.type as Resource["type"],
    createdBy: (r.created_by as string) ?? "",
    createdByName: (r.created_by_name as string) ?? "",
    createdAt: r.created_at as string,
    updatedAt: (r.updated_at as string) ?? r.created_at as string,
  };
}

export async function getResources(): Promise<Resource[]> {
  const { data, error } = await supabase
    .from("resources")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((r) => toResource(r as Record<string, unknown>));
}

export async function createResource(resource: Resource): Promise<Resource> {
  const { data, error } = await supabase
    .from("resources")
    .insert({
      id: resource.id,
      title: resource.title,
      description: resource.description,
      category: resource.category,
      content: resource.content,
      type: resource.type,
      created_by: resource.createdBy,
      created_by_name: resource.createdByName,
      created_at: resource.createdAt,
      updated_at: resource.updatedAt,
    })
    .select()
    .single();
  if (error) throw error;
  return toResource(data as Record<string, unknown>);
}

export async function updateResource(id: string, updates: Partial<Resource>): Promise<Resource | null> {
  const dbUpdates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (updates.title !== undefined) dbUpdates.title = updates.title;
  if (updates.description !== undefined) dbUpdates.description = updates.description;
  if (updates.category !== undefined) dbUpdates.category = updates.category;
  if (updates.content !== undefined) dbUpdates.content = updates.content;
  if (updates.type !== undefined) dbUpdates.type = updates.type;
  const { data, error } = await supabase.from("resources").update(dbUpdates).eq("id", id).select().maybeSingle();
  if (error) throw error;
  return data ? toResource(data as Record<string, unknown>) : null;
}

export async function deleteResource(id: string): Promise<void> {
  await supabase.from("resources").delete().eq("id", id);
}

// ─── Candidate portal data ────────────────────────────────────────────────────

export async function getPortalData(candidateId: string): Promise<Record<string, unknown>> {
  const { data, error } = await supabase
    .from("candidates")
    .select("portal_data")
    .eq("id", candidateId)
    .maybeSingle();
  if (error) throw error;
  return (data?.portal_data as Record<string, unknown>) ?? {};
}

export async function savePortalDataKey(candidateId: string, key: string, value: unknown): Promise<void> {
  const current = await getPortalData(candidateId);
  const { error } = await supabase
    .from("candidates")
    .update({ portal_data: { ...current, [key]: value } })
    .eq("id", candidateId);
  if (error) throw error;
}

// ─── Member earnings ──────────────────────────────────────────────────────────

function toEarning(r: Record<string, unknown>): MemberEarning {
  return {
    id: r.id as string,
    userId: r.user_id as string,
    candidateId: r.candidate_id as string,
    candidateName: (r.candidate_name as string) ?? "",
    candidates:
      Array.isArray(r.candidates) && r.candidates.length > 0
        ? (r.candidates as { id: string; name: string }[]).map((c) => ({ id: c.id, name: c.name ?? "" }))
        : [{ id: r.candidate_id as string, name: (r.candidate_name as string) ?? "" }],
    role: (r.role as MemberEarning["role"]) ?? "lead_coach",
    amount: Number(r.amount ?? 0),
    currency: (r.currency as string) ?? "AED",
    status: (r.status as MemberEarning["status"]) ?? "pending",
    entryDate: String(r.entry_date ?? "").slice(0, 10),
    note: (r.note as string) ?? "",
    createdBy: (r.created_by as string) ?? null,
    createdAt: r.created_at as string,
    updatedAt: r.updated_at as string,
  };
}

export async function getEarningsForUser(userId: string): Promise<MemberEarning[]> {
  const { data, error } = await supabase
    .from("member_earnings")
    .select("*")
    .eq("user_id", userId)
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((r) => toEarning(r as Record<string, unknown>));
}

export async function createEarning(e: Omit<MemberEarning, "createdAt" | "updatedAt" | "candidateId" | "candidateName">): Promise<MemberEarning> {
  const { data, error } = await supabase
    .from("member_earnings")
    .insert({
      id: e.id,
      user_id: e.userId,
      candidate_id: e.candidates[0].id,
      candidate_name: e.candidates[0].name,
      candidates: e.candidates,
      role: e.role,
      amount: e.amount,
      currency: e.currency,
      status: e.status,
      entry_date: e.entryDate,
      note: e.note,
      created_by: e.createdBy,
    })
    .select()
    .single();
  if (error) throw error;
  return toEarning(data as Record<string, unknown>);
}

export async function updateEarning(
  id: string,
  userId: string,
  u: Partial<Pick<MemberEarning, "candidates" | "role" | "amount" | "currency" | "status" | "entryDate" | "note">>
): Promise<MemberEarning | null> {
  const db: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (u.candidates !== undefined && u.candidates.length > 0) {
    db.candidates = u.candidates;
    db.candidate_id = u.candidates[0].id;
    db.candidate_name = u.candidates[0].name;
  }
  if (u.role !== undefined) db.role = u.role;
  if (u.amount !== undefined) db.amount = u.amount;
  if (u.currency !== undefined) db.currency = u.currency;
  if (u.status !== undefined) db.status = u.status;
  if (u.entryDate !== undefined) db.entry_date = u.entryDate;
  if (u.note !== undefined) db.note = u.note;
  const { data, error } = await supabase
    .from("member_earnings")
    .update(db)
    .eq("id", id)
    .eq("user_id", userId) // an entry can only be changed through the member it belongs to
    .select()
    .maybeSingle();
  if (error) throw error;
  return data ? toEarning(data as Record<string, unknown>) : null;
}

export async function deleteEarning(id: string, userId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from("member_earnings")
    .delete()
    .eq("id", id)
    .eq("user_id", userId)
    .select("id");
  if (error) throw error;
  return (data ?? []).length > 0;
}

// ─── Bulk admin status changes ────────────────────────────────────────────────

export async function bulkUpdateAdminStatuses(
  ids: string[],
  updates: { invoiceStatus?: Candidate["invoiceStatus"]; invoiceDate?: string | null; costingStatus?: Candidate["costingStatus"] },
  updatedBy: string
): Promise<{ id: string; candidateName: string }[]> {
  const db: Record<string, unknown> = { updated_at: new Date().toISOString(), updated_by: updatedBy };
  if (updates.invoiceStatus !== undefined) db.invoice_status = updates.invoiceStatus;
  if (updates.invoiceDate !== undefined) db.invoice_date = updates.invoiceDate;
  if (updates.costingStatus !== undefined) db.costing_status = updates.costingStatus;
  const { data, error } = await supabase.from("candidates").update(db).in("id", ids).select("id, candidate_name");
  if (error) throw error;
  return (data ?? []).map((r) => ({ id: r.id as string, candidateName: (r.candidate_name as string) ?? "" }));
}

// Resolve candidate ids to {id, name}, preserving the order given. Returns null if any id is unknown.
export async function resolveCandidateRefs(ids: string[]): Promise<{ id: string; name: string }[] | null> {
  const { data, error } = await supabase.from("candidates").select("id, candidate_name").in("id", ids);
  if (error) throw error;
  const byId = new Map((data ?? []).map((r) => [r.id as string, (r.candidate_name as string) ?? ""]));
  if (ids.some((id) => !byId.has(id))) return null;
  return ids.map((id) => ({ id, name: byId.get(id)! }));
}
