/* StayReview — Supabase backend connector.
   Loaded after core.js. When js/supabase-config.js is present it replaces the browser-only data layer
   (SR.Api, SR.Admin) with real accounts and a real database. Pages do not change: they keep calling
   the same Api / Admin methods. Security rules live in the database (see supabase/01_schema.sql). */
(function () {
  "use strict";
  const cfg = window.SR_SUPABASE;
  if (!cfg || !cfg.url || !cfg.key || !window.supabase || !window.SR) return;

  const SR = window.SR, { Api, Admin, Payments, CERT_CONFIG, Opportunities, EMAIL_RE, randomHex } = SR;

  /* Session storage that still works if the browser blocks localStorage. */
  const mem = {};
  const storage = {
    getItem(k) { try { const v = localStorage.getItem(k); if (v !== null) return v; } catch (e) {} return k in mem ? mem[k] : null; },
    setItem(k, v) { try { localStorage.setItem(k, v); delete mem[k]; } catch (e) { mem[k] = v; } },
    removeItem(k) { try { localStorage.removeItem(k); } catch (e) {} delete mem[k]; }
  };
  const sb = window.supabase.createClient(cfg.url, cfg.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storage } });
  SR.sb = sb; SR.backend = "supabase";

  /* ---------- errors ---------- */
  function friendly(err) {
    const m = String((err && err.message) || err || "");
    if (/failed to fetch|networkerror|load failed|network request/i.test(m)) return "Can’t reach the server. Check your connection and try again.";
    if (/invalid login credentials/i.test(m)) return "Incorrect email or password.";
    if (/already registered|already been registered|user_already_exists/i.test(m)) return "An account with this email already exists. Try logging in.";
    if (/email not confirmed/i.test(m)) return "Please confirm your email first. Check your inbox for the link.";
    if (/rate limit|too many|for security purposes/i.test(m)) return "Too many attempts. Please wait a minute and try again.";
    if (/jwt|not authenticated|auth session missing/i.test(m)) return "Please log in again.";
    if (/row-level security|permission denied/i.test(m)) return "You do not have permission to do that.";
    return m || "Something went wrong. Please try again.";
  }
  function ok(res) { if (res && res.error) throw new Error(friendly(res.error)); return res ? res.data : null; }
  const iso = () => new Date().toISOString();
  const pub = (p, email) => p ? { id: p.id, name: p.name, email: p.email || email, strength: p.strength, location: p.location, createdAt: p.created_at, isAdmin: !!p.is_admin, adminScope: p.admin_scope || null, country: p.country || null, disabled: !!p.disabled, disabledNote: p.disabled_note || "", levelOverride: p.level_override == null ? null : Number(p.level_override) } : null;

  /* ---------- public data: briefs, rules and settings (loaded once per page) ---------- */
  let settingsCache = { cert: {} };
  async function loadPublic() {
    const [b, s] = await Promise.all([
      sb.from("briefs").select("id,position,paused,data").order("position", { ascending: true }),
      sb.from("settings").select("key,value")
    ]);
    const settings = {}; (ok(s) || []).forEach(r => { settings[r.key] = r.value; });
    settingsCache = { rules: settings.rules || {}, levels: settings.levels, cert: settings.cert || {}, payouts: settings.payouts || {}, review: settings.review || {} };
    if (Number(settingsCache.review.minWords) > 0) SR.Limits.minWords = Number(settingsCache.review.minWords);
    if (Number(settingsCache.review.maxWords) > 0) SR.Limits.maxWords = Number(settingsCache.review.maxWords);
    if (Number(settingsCache.payouts.minimum) > 0) SR.Limits.minPayout = Number(settingsCache.payouts.minimum);
    const rows = (ok(b) || []).map(r => Object.assign({}, r.data, { id: r.id, paused: !!r.paused }));
    if (window.SR_PREPARE && rows.length) window.SR_PREPARE(rows, settingsCache.rules, settingsCache.levels);
    const c = settingsCache.cert;
    if (Number(c.price) > 0) CERT_CONFIG.price = Number(c.price);
    if (c.checkoutUrl) { CERT_CONFIG.checkoutUrl = c.checkoutUrl; Payments.checkoutUrl = c.checkoutUrl; Payments.isLive = true; }
    if (typeof c.supportEmail === "string" && c.supportEmail) CERT_CONFIG.supportEmail = c.supportEmail;
    try { SR.fillPrices(); } catch (e) {}
  }
  let readyP = null;
  const ready = () => readyP || (readyP = loadPublic().catch((e) => { readyP = null; throw e; }));

  /* ---------- accounts ---------- */
  let meCache = null, meAt = 0;
  async function currentProfile() {
    const { data } = await sb.auth.getSession();
    const user = data && data.session && data.session.user; if (!user) return null;
    const res = await sb.from("profiles").select("*").eq("id", user.id).maybeSingle();
    const p = ok(res);
    return p ? pub(p, user.email) : { id: user.id, name: (user.user_metadata && user.user_metadata.name) || "", email: user.email, strength: "", location: "", createdAt: user.created_at, isAdmin: false };
  }
  const NAME = SR.nameProblem, PW = SR.passwordProblem;

  Object.assign(Api, {
    async me() {
      if (meCache && Date.now() - meAt < 15000) return meCache;
      try { meCache = await currentProfile(); } catch (e) { meCache = null; }
      if (meCache && meCache.disabled && !meCache.isAdmin) { meCache = null; try { await sb.auth.signOut(); } catch (e) {} }
      meAt = Date.now(); return meCache;
    },
    async register({ name, email, password, strength, location }) {
      const normalized = String(email || "").trim().toLowerCase();
      if (!EMAIL_RE.test(normalized) || normalized.length > 120) throw new Error("Enter a valid email address.");
      const nameErr = NAME(name); if (nameErr) throw new Error(nameErr);
      const pwErr = PW(password, { email: normalized }); if (pwErr) throw new Error(pwErr);
      const res = await sb.auth.signUp({ email: normalized, password, options: { data: { name: String(name).trim().replace(/\s+/g, " "), strength: strength || "", location: String(location || "").trim().slice(0, 80), ref: (function () { try { return localStorage.getItem("sr_ref") || ""; } catch (e) { return ""; } })() } } });
      if (res.error) throw new Error(friendly(res.error));
      if (!res.data.session) {
        // Supabase returns no session when "Confirm email" is on, and when the email already exists.
        throw new Error("Check your email to confirm your account, then log in.");
      }
      meCache = null; return Api.me();
    },
    async login(email, password) {
      const res = await sb.auth.signInWithPassword({ email: String(email || "").trim().toLowerCase(), password: String(password || "") });
      if (res.error) throw new Error(friendly(res.error));
      meCache = null;
      const prof = await currentProfile().catch(() => null);
      if (prof && prof.disabled && !prof.isAdmin) { try { await sb.auth.signOut(); } catch (e) {} throw new Error("This account has been deactivated. Please contact support."); }
      return Api.me();
    },
    async logout() { meCache = null; try { await sb.auth.signOut(); } catch (e) {} },
    async changePassword(userId, current, next) {
      const me = await Api.me(); if (!me) throw new Error("Please log in again.");
      const err = PW(next, { email: me.email }); if (err) throw new Error(err);
      if (current === next) throw new Error("Choose a new password that differs from the current one.");
      const check = await sb.auth.signInWithPassword({ email: me.email, password: String(current || "") });
      if (check.error) throw new Error("Your current password is not correct.");
      const res = await sb.auth.updateUser({ password: next });
      if (res.error) throw new Error(friendly(res.error));
      return true;
    },
    async requestPasswordReset(email) {
      const res = await sb.auth.resetPasswordForEmail(String(email || "").trim(), { redirectTo: new URL("/reset", location.href).href });
      if (res.error && /rate limit|too many|security/i.test(res.error.message)) return { sent: false, reason: "Please wait a minute before asking for another link." };
      return { sent: true };   // same answer whether or not the account exists
    },
    async updateProfile(userId, patch) {
      const upd = {};
      if (patch.name !== undefined) { const ne = NAME(patch.name); if (ne) throw new Error(ne); upd.name = String(patch.name).trim().replace(/\s+/g, " "); }
      if (patch.strength !== undefined) upd.strength = patch.strength;
      if (patch.location !== undefined) upd.location = String(patch.location).trim().slice(0, 80);
      ok(await sb.from("profiles").update(upd).eq("id", userId));
      meCache = null; return Api.me();
    },
    async deleteAccount() { ok(await sb.rpc("delete_account")); meCache = null; try { await sb.auth.signOut(); } catch (e) {} },

    /* ---------- reviewer data ---------- */
    async getData(userId) {
      await ready();
      const dayAgo = new Date(Date.now() - 864e5).toISOString();
      const [p, c, r, t, a] = await Promise.all([
        sb.from("profiles").select("saved,level_override").eq("id", userId).maybeSingle(),
        sb.from("certifications").select("cert").eq("user_id", userId).maybeSingle(),
        sb.from("reservations").select("brief_id,data").eq("user_id", userId),
        sb.from("tickets").select("data,created_at").eq("user_id", userId).order("created_at", { ascending: false }),
        sb.from("apply_log").select("created_at").eq("user_id", userId).gt("created_at", dayAgo)
      ]);
      const reservations = {}; (ok(r) || []).forEach(x => { reservations[x.brief_id] = x.data; });
      const pr = ok(p), cr = ok(c);
      return { saved: (pr && pr.saved) || [], levelOverride: pr && pr.level_override != null ? Number(pr.level_override) : null, reservations, cert: cr ? cr.cert : null, tickets: (ok(t) || []).map(x => x.data), applyLog: (ok(a) || []).map(x => x.created_at) };
    },
    async _saveData() { throw new Error("Not available with the server backend."); },
    async setSaved(userId, ids) { ok(await sb.from("profiles").update({ saved: ids }).eq("id", userId)); return Api.getData(userId); },

    /* ---------- certification (the database refuses any attempt to certify yourself) ---------- */
    async slotsTaken() { await ready(); const rows = ok(await sb.rpc("slots_taken")) || []; const m = {}; rows.forEach(x => { m[x.brief_id] = Number(x.taken); }); return m; },
    async activeBriefs() { await ready(); return Opportunities.active(await Api.slotsTaken()); },
    async capacity(userId) { return Opportunities.capacity(await Api.getData(userId)); },

    async reserve(userId, jobId, { date, note }) { await ready(); return ok(await sb.rpc("reserve_brief", { p_brief: jobId, p_date: date || "", p_note: note || "" })); },
    async cancelReservation(userId, jobId) { ok(await sb.rpc("cancel_reservation", { p_brief: jobId })); return Api.getData(userId); },
    async submitReport(userId, jobId, text, ratings) { return ok(await sb.rpc("submit_report", { p_brief: jobId, p_text: text, p_ratings: ratings || null })); },

    /* ---------- payouts ---------- */
    async getBalance() { await ready(); return ok(await sb.rpc("balance_summary")); },
    async listPayoutAccounts(userId) { return ok(await sb.from("payout_accounts").select("id,method,details,created_at").eq("user_id", userId).order("created_at", { ascending: true })) || []; },
    async addPayoutAccount(userId, method, details, password) {
      // Re-check the password before anything that moves money is saved.
      const me = await Api.me(); if (!me) throw new Error("Please log in again.");
      const check = await sb.auth.signInWithPassword({ email: me.email, password: String(password || "") });
      if (check.error) throw new Error("Your password is not correct.");
      return ok(await sb.rpc("add_payout_account", { p_method: method, p_details: details }));
    },
    async removePayoutAccount(userId, id, password) {
      const me = await Api.me(); if (!me) throw new Error("Please log in again.");
      const check = await sb.auth.signInWithPassword({ email: me.email, password: String(password || "") });
      if (check.error) throw new Error("Your password is not correct.");
      ok(await sb.rpc("remove_payout_account", { p_id: id }));
    },
    async requestWithdrawal(userId, accountId, amount, wallet) { return ok(await sb.rpc("request_withdrawal", { p_account: accountId, p_amount: amount, p_wallet: wallet || "referral" })); },
    async listWithdrawals(userId) { return ok(await sb.from("withdrawals").select("id,amount,fee,wallet,status,account,reference,note,created_at,processed_at").eq("user_id", userId).order("created_at", { ascending: false })) || []; },

    async createTicket(userId, { topic, message }) {
      const t = { id: "T-" + randomHex(3).toUpperCase(), topic, message: String(message).trim(), status: "open", createdAt: iso(), replies: [] };
      ok(await sb.from("tickets").insert({ id: t.id, user_id: userId, data: t })); return t;
    },
    async listTickets(userId) { return (await Api.getData(userId)).tickets; }
  });

  /* ---- certification steps: same rules as before, stored in the certifications table ---- */
  const COOLDOWN_MS = () => (CERT_CONFIG.cooldownHours == null ? 30 / 3600 : CERT_CONFIG.cooldownHours) * 3600000;
  const newCert = () => ({ status: "in_progress", application: null, test: { attempts: 0, passed: false, score: null, total: null, takenAt: null, lastFailedAt: null }, sample: null, payment: null, submittedAt: null, decidedAt: null, decisionNote: "" });
  async function loadCert(uid) { const r = ok(await sb.from("certifications").select("cert").eq("user_id", uid).maybeSingle()); return r ? r.cert : null; }
  async function saveCert(uid, cert) {
    const upd = ok(await sb.from("certifications").update({ cert }).eq("user_id", uid).select("user_id"));
    if (upd && upd.length) return cert;
    const ins = await sb.from("certifications").insert({ user_id: uid, cert });
    if (ins.error) {
      // The row already exists (a second request got there first): update it instead of failing.
      if (ins.error.code === "23505" || /duplicate key/i.test(ins.error.message || "")) {
        const again = ok(await sb.from("certifications").update({ cert }).eq("user_id", uid).select("user_id"));
        if (again && again.length) return cert;
        throw new Error("Your progress could not be saved. Please reload the page and try again.");
      }
      throw new Error(ins.error.message);
    }
    return cert;
  }

  Object.assign(Api, {
    async saveApplication(userId, application) {
      let c = await loadCert(userId);
      if (c && c.status !== "in_progress") throw new Error("Your application can no longer be edited.");
      c = c || newCert(); c.application = application; c.status = "in_progress"; return saveCert(userId, c);
    },
    // The questions and the answer key stay on the server; the browser only receives questions and sends back its choices.
    async startTest() {
      return ok(await sb.rpc("start_test"));
    },
    async submitTest(userId, attempt, answers) {
      return ok(await sb.rpc("submit_test", { p_attempt: attempt, p_answers: answers }));
    },
    async saveSampleDraft(userId, text) {
      const c = await loadCert(userId);
      if (!c || !c.test.passed) throw new Error("Pass the knowledge test first.");
      if (c.status !== "in_progress") throw new Error("Your certification has already been submitted.");
      c.sample = { text: String(text).trim(), savedAt: iso() }; return saveCert(userId, c);
    },
    async recordPayment(userId, payment) {
      const c = await loadCert(userId);
      if (!c || !c.application) throw new Error("Complete the application first.");
      if (c.status !== "in_progress") throw new Error("Your certification has already been submitted.");
      const ref = String(payment.ref || "").trim(), mail = String(payment.email || "").trim();
      if (!ref && !mail) throw new Error("Enter the email you used at checkout.");
      if (ref && ref.length < 4) throw new Error("That payment reference looks too short.");
      c.payment = { status: "claimed", amount: CERT_CONFIG.price, currency: CERT_CONFIG.currency, ref, email: String(payment.email || "").trim(), method: "checkout-link", claimedAt: iso(), verifiedAt: null };
      c.paymentNote = ""; return saveCert(userId, c);
    },
    async submitCertification(userId) {
      const c = await loadCert(userId);
      if (!c || !c.application) throw new Error("Complete the application first.");
      if (!c.payment || (!c.payment.ref && !c.payment.email)) throw new Error("Enter the email you used at checkout.");
      if (c.status !== "in_progress") throw new Error("Your certification has already been submitted.");
      c.status = "pending_review"; c.submittedAt = iso(); return saveCert(userId, c);
    },
    async reapplyCertification(userId) {
      const c = await loadCert(userId);
      if (!c || c.status !== "rejected") throw new Error("Nothing to reapply for.");
      ok(await sb.from("certifications").delete().eq("user_id", userId)); return null;
    }
  });

  /* =====================================================================
     ADMIN — allowed only when profiles.is_admin is true (enforced by the database, not by this file).
     Make yourself admin once in the SQL editor:  update public.profiles set is_admin = true where email = 'you@example.com';
     ===================================================================== */
  let adminBriefs = [];
  Object.assign(Admin, {
    async isConfigured() { return true; },
    async currentAdmin() { const u = await Api.me(); return u && u.isAdmin ? u : null; },
    async claimFirstAdmin() { throw new Error("Admin accounts are set up in the database."); },
    async all() {
      await this._guard(); await ready();
      const [p, c, r, t, a, b, adj] = await Promise.all([
        sb.from("profiles").select("*").eq("is_admin", false),
        sb.from("certifications").select("user_id,cert"),
        sb.from("reservations").select("user_id,brief_id,data"),
        sb.from("tickets").select("user_id,data,created_at"),
        sb.from("apply_log").select("user_id,created_at").gt("created_at", new Date(Date.now() - 864e5).toISOString()),
        sb.from("briefs").select("id,position,paused,data").order("position", { ascending: true }),
        sb.from("balance_adjustments").select("user_id,amount,note,created_at").order("created_at", { ascending: false })
      ]);
      adminBriefs = ok(b) || [];
      const by = (rows) => { const m = {}; (rows || []).forEach(x => { (m[x.user_id] = m[x.user_id] || []).push(x); }); return m; };
      const certs = {}; (ok(c) || []).forEach(x => { certs[x.user_id] = x.cert; });
      const res = by(ok(r)), tix = by(ok(t)), log = by(ok(a)), adjs = by(ok(adj));
      return (ok(p) || []).map(pr => {
        const reservations = {}; (res[pr.id] || []).forEach(x => { reservations[x.brief_id] = x.data; });
        return { user: pub(pr), data: { saved: pr.saved || [], levelOverride: pr.level_override == null ? null : Number(pr.level_override), adjustments: (adjs[pr.id] || []).map(x => ({ amount: Number(x.amount), note: x.note, at: x.created_at })), reservations, cert: certs[pr.id] || null, tickets: (tix[pr.id] || []).sort((x, y) => new Date(y.created_at) - new Date(x.created_at)).map(x => x.data), applyLog: (log[pr.id] || []).map(x => x.created_at) } };
      });
    },
    async setDisabled(userId, disabled, note) { await this._guard(); ok(await sb.rpc("admin_set_disabled", { p_user: userId, p_disabled: !!disabled, p_note: note || "" })); },
    async setLevel(userId, level) { await this._guard(); ok(await sb.rpc("admin_set_level", { p_user: userId, p_level: level == null || level === "" ? null : Number(level) })); },
    async adjustBalance(userId, amount, note) { await this._guard(); return ok(await sb.rpc("admin_adjust_balance", { p_user: userId, p_amount: Number(amount), p_note: note || "" })); },
    async revokeCertification(userId, note) { await this._guard(); ok(await sb.rpc("admin_revoke_certification", { p_user: userId, p_note: note || "" })); },
    async _mutateCert(userId, fn) { await this._guard(); const c = await loadCert(userId); if (!c) throw new Error("No certification record."); const out = fn(c); await saveCert(userId, c); return out || c; },
    async _mutateRes(userId, jobId, fn) {
      await this._guard();
      const row = ok(await sb.from("reservations").select("data").eq("user_id", userId).eq("brief_id", jobId).maybeSingle());
      if (!row) throw new Error("Reservation not found.");
      const d = row.data; fn(d);
      ok(await sb.from("reservations").update({ data: d }).eq("user_id", userId).eq("brief_id", jobId)); return d;
    },
    async _mutateTicket(userId, ticketId, fn) {
      await this._guard();
      const row = ok(await sb.from("tickets").select("data").eq("id", ticketId).maybeSingle());
      if (!row) throw new Error("Request not found.");
      const d = row.data; fn(d); ok(await sb.from("tickets").update({ data: d }).eq("id", ticketId)); return d;
    },

    async verifyPayment(userId) {
      return this._mutateCert(userId, c => {
        if (!c.payment) throw new Error("No payment on this application.");
        const t = iso(); c.payment.status = "verified"; c.payment.verifiedAt = t;
        c.status = "certified"; c.decidedAt = t; c.decisionNote = ""; c.paymentNote = "";
        if (!c.certificateId) { c.certificateId = "SR-" + randomHex(4).toUpperCase(); c.issuedAt = t; }
      });
    },
    async paymentNotFound(userId, note) {
      return this._mutateCert(userId, c => {
        if (!c.payment) throw new Error("No payment on this application.");
        const ref = c.payment.ref;
        c.lastNotFound = { ref, at: iso(), name: "" };
        c.payment = null; c.status = "in_progress"; c.submittedAt = null;
        c.paymentNote = (note && note.trim()) || ("We could not match reference " + ref + " to a payment. Please check the reference on your receipt and enter it again.");
      });
    },
    async requestCertChanges(userId, note) {
      return this._mutateCert(userId, c => {
        c.status = "rejected"; c.decidedAt = iso();
        c.decisionNote = (note && note.trim()) || "Your application needs a few changes. You can start a new application whenever you are ready.";
      });
    },
    async clearCooldown(userId) { return this._mutateCert(userId, c => { c.test.lastFailedAt = null; }); },

    async approveReport(userId, jobId, rubric) {
      return this._mutateRes(userId, jobId, r => { if (r.status !== "submitted") throw new Error("This report is not waiting for review."); r.status = "approved"; r.reviewedAt = iso(); r.reviewNote = ""; r.rubric = rubric || []; });
    },
    async requestReportChanges(userId, jobId, note) {
      return this._mutateRes(userId, jobId, r => {
        if (r.status !== "submitted") throw new Error("This report is not waiting for review.");
        r.status = "rejected"; r.reviewedAt = iso();
        r.reviewNote = (note && note.trim()) || "Please add more detail to complete the rubric and submit the report again.";
      });
    },

    async replyTicket(userId, ticketId, text) {
      const msg = String(text || "").trim(); if (msg.length < 2) throw new Error("Write a reply first.");
      return this._mutateTicket(userId, ticketId, t => { t.replies = t.replies || []; t.replies.push({ text: msg, from: "staff", at: iso() }); t.status = "answered"; t.answeredAt = iso(); });
    },
    async setTicketStatus(userId, ticketId, status) {
      return this._mutateTicket(userId, ticketId, t => { t.status = status; if (status === "answered") t.answeredAt = iso(); });
    },

    /* settings and briefs */
    config() {
      const edits = {}; adminBriefs.forEach(r => { if (r.data.slots) edits[r.id] = { slots: r.data.slots }; });
      return { cert: settingsCache.cert || {}, rules: settingsCache.rules || {}, edits };
    },
    async editBrief(id, fields) {
      await this._guard();
      const row = ok(await sb.from("briefs").select("data,paused").eq("id", id).maybeSingle()); if (!row) throw new Error("Brief not found.");
      const d = Object.assign({}, row.data); let paused = row.paused;
      Object.keys(fields).forEach(k => {
        if (k === "paused") { paused = !!fields[k]; return; }
        const v = fields[k];
        if (v === "" || v === null || v === undefined || (Array.isArray(v) && !v.length)) delete d[k]; else d[k] = v;
      });
      ok(await sb.from("briefs").update({ data: d, paused }).eq("id", id));
    },
    async addBrief(b) {
      await this._guard();
      const rows = ok(await sb.from("briefs").select("id,position")) || [];
      const id = Math.max(-1, ...rows.map(r => r.id)) + 1, position = Math.max(-1, ...rows.map(r => r.position)) + 1;
      const data = Object.assign({ category: "interiors", categoryLabel: "Hospitality", image: "", requirements: [] }, b, { id, code: "SR-" + (101 + id) });
      ok(await sb.from("briefs").insert({ id, position, paused: false, data }));
    },
    async moveBrief(id, dir) {
      await this._guard();
      const rows = (ok(await sb.from("briefs").select("id,position").order("position", { ascending: true })) || []);
      const i = rows.findIndex(r => r.id === id), j = i + dir; if (i < 0 || j < 0 || j >= rows.length) return;
      const a = rows[i], b = rows[j];
      ok(await sb.from("briefs").update({ position: b.position }).eq("id", a.id));
      ok(await sb.from("briefs").update({ position: a.position }).eq("id", b.id));
    },
    async saveRules(rules, cert, limits) {
      await this._guard();
      const nr = Object.assign({}, settingsCache.rules, rules), nc = Object.assign({}, settingsCache.cert, cert);
      const rows = [{ key: "rules", value: nr }, { key: "cert", value: nc }];
      if (limits) {
        rows.push({ key: "payouts", value: Object.assign({}, settingsCache.payouts, { minimum: limits.minPayout }) });
        rows.push({ key: "review", value: Object.assign({}, settingsCache.review, { minWords: limits.minWords, maxWords: limits.maxWords }) });
      }
      ok(await sb.from("settings").upsert(rows));
    },

    /* payouts queue for staff */
    async withdrawals() {
      await this._guard();
      const [w, p] = await Promise.all([sb.from("withdrawals").select("*").order("created_at", { ascending: false }), sb.from("profiles").select("id,name,email")]);
      const who = {}; (ok(p) || []).forEach(x => { who[x.id] = x; });
      return (ok(w) || []).map(x => Object.assign({}, x, { user: who[x.user_id] || { name: "Unknown", email: "" } }));
    },
    async processWithdrawal(id, status, reference, note) {
      await this._guard(); return ok(await sb.rpc("admin_process_withdrawal", { p_id: id, p_status: status, p_reference: reference || "", p_note: note || "" }));
    }
  });
})();
