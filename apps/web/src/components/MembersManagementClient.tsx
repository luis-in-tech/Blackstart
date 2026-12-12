"use client";

import { useCallback, useEffect, useId, useState, type FormEvent } from "react";
import {
  Ban,
  Check,
  Copy,
  Database,
  KeyRound,
  Mail,
  ShieldCheck,
  UserCheck,
  UserPlus,
  UserX,
  X,
} from "lucide-react";
import { getCsrfHeaders } from "@/lib/csrf-client";
import type {
  InvitationStatus,
  InvitationSummary,
  MemberSummary,
  StorageMode,
} from "@/lib/members-store";
import { formatManilaTimestamp } from "@/lib/ph-format";
import { BLACKSTART_ROLES, type BlackstartRole } from "@/lib/rbac";

interface MembersApiPayload {
  storageMode: StorageMode;
  currentUserId: string;
  isOrgAdmin: boolean;
  members: MemberSummary[];
  invitations: InvitationSummary[];
}

interface IssuedLinkBanner {
  kind: "invite" | "reset";
  email: string;
  url: string;
  subtitle: string;
}

const INVITATION_STATUS_BADGE: Record<InvitationStatus, string> = {
  accepted: "border-emerald-stable/40 bg-emerald-stable/12 text-emerald-stable",
  pending: "border-cyan-live/40 bg-cyan-live/12 text-cyan-live",
  revoked: "border-red-bleed/40 bg-red-bleed/12 text-red-bleed",
  expired: "border-amber-alert/40 bg-amber-alert/12 text-amber-alert",
};

export function MembersManagementClient() {
  const headingId = useId();
  const inviteEmailId = useId();
  const inviteRoleId = useId();

  const [loading, setLoading] = useState(true);
  const [storageMode, setStorageMode] = useState<StorageMode>("memory");
  const [currentUserId, setCurrentUserId] = useState<string>("");
  const [isOrgAdmin, setIsOrgAdmin] = useState(false);
  const [members, setMembers] = useState<MemberSummary[]>([]);
  const [invitations, setInvitations] = useState<InvitationSummary[]>([]);

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<BlackstartRole>("Field Auditor");
  const [submittingInvite, setSubmittingInvite] = useState(false);
  const [busyMemberId, setBusyMemberId] = useState<string | null>(null);
  const [busyInviteId, setBusyInviteId] = useState<string | null>(null);
  const [issuedBanner, setIssuedBanner] = useState<IssuedLinkBanner | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadMembers = useCallback(async () => {
    try {
      const response = await fetch("/api/v1/members", {
        method: "GET",
        cache: "no-store",
      });
      if (!response.ok) {
        const err = (await response.json()) as { error?: string };
        setErrorMessage(err.error ?? "Unable to load organization members.");
        return;
      }
      const data = (await response.json()) as MembersApiPayload;
      setStorageMode(data.storageMode);
      setCurrentUserId(data.currentUserId);
      setIsOrgAdmin(data.isOrgAdmin);
      setMembers(data.members);
      setInvitations(data.invitations);
    } catch {
      setErrorMessage("Network error while loading organization members.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadMembers();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadMembers]);

  async function handleCopyUrl(url: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      setCopiedUrl(false);
    }
  }

  async function handleCreateInvitation(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setSubmittingInvite(true);
    setErrorMessage(null);
    setCopiedUrl(false);

    try {
      const response = await fetch("/api/v1/members/invitations", {
        method: "POST",
        headers: getCsrfHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          email: inviteEmail.trim(),
          role: inviteRole,
        }),
      });
      const body = (await response.json()) as {
        error?: string;
        invitation?: InvitationSummary;
        invitePath?: string;
      };
      if (!response.ok || body.invitation === undefined || body.invitePath === undefined) {
        setErrorMessage(body.error ?? "Failed to create invitation.");
        return;
      }

      const fullUrl = `${window.location.origin}${body.invitePath}`;
      setIssuedBanner({
        kind: "invite",
        email: body.invitation.email,
        url: fullUrl,
        subtitle: `Role: ${body.invitation.role} · Expires ${formatManilaTimestamp(body.invitation.expiresAt)}`,
      });
      setInviteEmail("");
      await loadMembers();
    } catch {
      setErrorMessage("Network error while creating invitation.");
    } finally {
      setSubmittingInvite(false);
    }
  }

  async function handleUpdateMember(
    member: MemberSummary,
    patch: { role?: BlackstartRole; isOrgAdmin?: boolean; deactivated?: boolean },
  ): Promise<void> {
    setBusyMemberId(member.id);
    setErrorMessage(null);

    try {
      const response = await fetch(`/api/v1/members/${encodeURIComponent(member.id)}`, {
        method: "PATCH",
        headers: getCsrfHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(patch),
      });
      const body = (await response.json()) as { error?: string };
      if (!response.ok) {
        setErrorMessage(body.error ?? "Failed to update member access.");
        return;
      }
      await loadMembers();
    } catch {
      setErrorMessage("Network error while updating member.");
    } finally {
      setBusyMemberId(null);
    }
  }

  async function handleIssueResetLink(member: MemberSummary): Promise<void> {
    setBusyMemberId(member.id);
    setErrorMessage(null);
    setCopiedUrl(false);

    try {
      const response = await fetch(`/api/v1/members/${encodeURIComponent(member.id)}/reset-link`, {
        method: "POST",
        headers: getCsrfHeaders({ "Content-Type": "application/json" }),
      });
      const body = (await response.json()) as {
        error?: string;
        resetPath?: string;
        expiresAt?: string;
        targetEmail?: string;
      };
      if (!response.ok || body.resetPath === undefined || body.expiresAt === undefined) {
        setErrorMessage(body.error ?? "Failed to issue password reset link.");
        return;
      }

      const fullUrl = `${window.location.origin}${body.resetPath}`;
      setIssuedBanner({
        kind: "reset",
        email: body.targetEmail ?? member.email,
        url: fullUrl,
        subtitle: `Single-use password reset · Expires ${formatManilaTimestamp(body.expiresAt)}`,
      });
    } catch {
      setErrorMessage("Network error while issuing password reset link.");
    } finally {
      setBusyMemberId(null);
    }
  }

  async function handleRevokeInvitation(invitation: InvitationSummary): Promise<void> {
    setBusyInviteId(invitation.id);
    setErrorMessage(null);

    try {
      const response = await fetch(
        `/api/v1/members/invitations/${encodeURIComponent(invitation.id)}`,
        {
          method: "DELETE",
          headers: getCsrfHeaders(),
        },
      );
      const body = (await response.json()) as { error?: string };
      if (!response.ok) {
        setErrorMessage(body.error ?? "Failed to revoke invitation.");
        return;
      }
      await loadMembers();
    } catch {
      setErrorMessage("Network error while revoking invitation.");
    } finally {
      setBusyInviteId(null);
    }
  }

  return (
    <section aria-labelledby={headingId} className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[rgba(148,163,184,0.14)] pb-5 sm:flex-row sm:items-center">
        <div>
          <span className="font-mono text-xs text-cyan-live">
            MODULE F · ORGANIZATION ACCESS &amp; ROLE GOVERNANCE
          </span>
          <h1 id={headingId} className="mt-1 text-2xl font-bold tracking-tight text-text-primary">
            Members &amp; Invitations
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Invite organization operators, assign governance roles, manage admin access, and issue
            single-use password reset links.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`tabular-nums-mono inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs ${
              storageMode === "postgres"
                ? "border-emerald-stable/40 bg-emerald-stable/12 text-emerald-stable"
                : "border-cyan-live/35 bg-cyan-live/10 text-cyan-live"
            }`}
          >
            <Database className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{storageMode === "postgres" ? "POSTGRES CONNECTED" : "IN-MEMORY SANDBOX"}</span>
          </span>
          <span className="tabular-nums-mono rounded-md border border-[rgba(148,163,184,0.18)] bg-surface px-3 py-1.5 text-xs text-text-muted">
            {members.length} MEMBERS
          </span>
        </div>
      </div>

      {!loading && !isOrgAdmin && (
        <div className="rounded-xl border border-amber-alert/40 bg-amber-alert/10 px-4 py-3 text-xs text-amber-alert">
          You are viewing this roster in read-only mode. Only an organization admin can invite
          members, change roles, issue reset links, or deactivate accounts.
        </div>
      )}

      <div role="status" aria-live="polite" className="space-y-3">
        {errorMessage !== null && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-red-bleed/50 bg-red-bleed/12 px-4 py-3 text-xs text-red-bleed">
            <span>{errorMessage}</span>
            <button
              type="button"
              aria-label="Dismiss error"
              onClick={() => setErrorMessage(null)}
              className="rounded p-1 hover:bg-red-bleed/15"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {issuedBanner !== null && (
          <div className="rounded-xl border border-cyan-live/45 bg-cyan-live/10 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="font-mono text-xs font-semibold text-cyan-live">
                  {issuedBanner.kind === "invite"
                    ? `INVITATION LINK READY FOR ${issuedBanner.email.toUpperCase()}`
                    : `PASSWORD RESET LINK READY FOR ${issuedBanner.email.toUpperCase()}`}
                </div>
                <p className="mt-0.5 text-xs text-text-muted">{issuedBanner.subtitle}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void handleCopyUrl(issuedBanner.url);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-live px-3 py-1.5 font-mono text-xs font-semibold text-obsidian hover:bg-cyan-live/90"
                >
                  {copiedUrl ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  aria-label="Dismiss link banner"
                  onClick={() => setIssuedBanner(null)}
                  className="rounded-lg border border-[rgba(148,163,184,0.22)] bg-surface p-1.5 text-text-muted hover:text-text-primary"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="mt-3 overflow-x-auto rounded-lg border border-[rgba(148,163,184,0.18)] bg-obsidian px-3 py-2 font-mono text-xs text-text-primary">
              {issuedBanner.url}
            </div>
          </div>
        )}
      </div>

      {/* Invite someone */}
      <form
        onSubmit={(event) => {
          void handleCreateInvitation(event);
        }}
        className="rounded-xl border border-[rgba(148,163,184,0.14)] bg-surface/90 p-5 backdrop-blur"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-text-primary">Invite someone</h2>
            <p className="mt-1 text-xs text-text-muted">
              Email delivery isn&apos;t set up on this server, so you&apos;ll get a single-use
              invite link to send directly.
            </p>
          </div>
          <Mail className="h-4 w-4 shrink-0 text-cyan-live" aria-hidden="true" />
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-12 sm:items-end">
          <div className="flex flex-col gap-1.5 sm:col-span-6">
            <label htmlFor={inviteEmailId} className="text-xs font-medium text-text-primary">
              Corporate Email
            </label>
            <input
              id={inviteEmailId}
              type="email"
              required
              disabled={!isOrgAdmin || submittingInvite}
              placeholder="teammate@ec-partner.ph"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              className="min-h-11 rounded-lg border border-[rgba(148,163,184,0.22)] bg-obsidian px-3.5 py-2 text-sm text-text-primary placeholder:text-text-muted/50 disabled:opacity-50"
            />
          </div>

          <div className="flex flex-col gap-1.5 sm:col-span-4">
            <label htmlFor={inviteRoleId} className="text-xs font-medium text-text-primary">
              Role
            </label>
            <select
              id={inviteRoleId}
              disabled={!isOrgAdmin || submittingInvite}
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as BlackstartRole)}
              className="min-h-11 rounded-lg border border-[rgba(148,163,184,0.22)] bg-obsidian px-3.5 py-2 text-sm text-text-primary disabled:opacity-50"
            >
              {BLACKSTART_ROLES.map((entry) => (
                <option key={entry.role} value={entry.role}>
                  {entry.role}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={!isOrgAdmin || submittingInvite}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-cyan-live px-4 py-2 text-xs font-semibold text-obsidian transition-colors hover:bg-cyan-live/90 disabled:opacity-50"
            >
              <UserPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{submittingInvite ? "Creating..." : "Create Invitation"}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Members Roster */}
      <div className="rounded-xl border border-[rgba(148,163,184,0.14)] bg-surface/90 p-5 backdrop-blur">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-text-primary">Members</h2>
          <span className="font-mono text-xs text-text-muted">
            {members.filter((m) => m.deactivatedAt === null).length} active
          </span>
        </div>

        {loading ? (
          <div className="py-8 text-center font-mono text-xs text-text-muted">
            Loading organization roster...
          </div>
        ) : (
          <div className="table-region">
            <table className="responsive-grid-table w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[rgba(148,163,184,0.18)] font-mono text-[11px] text-text-muted">
                  <th className="py-2.5 pr-4">NAME</th>
                  <th className="py-2.5 pr-4">ROLE</th>
                  <th className="py-2.5 pr-4">STATUS</th>
                  <th className="py-2.5">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {members.map((member) => {
                  const isSelf = member.id === currentUserId;
                  const isDeactivated = member.deactivatedAt !== null;
                  const isBusy = busyMemberId === member.id;

                  return (
                    <tr
                      key={member.id}
                      className="border-b border-[rgba(148,163,184,0.1)] text-text-primary"
                    >
                      <th scope="row" className="py-3 pr-4 font-normal">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-text-primary">{member.fullName}</span>
                          {isSelf && (
                            <span className="rounded-full border border-cyan-live/40 bg-cyan-live/10 px-2 py-0.5 font-mono text-[10px] text-cyan-live">
                              you
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] text-text-muted">
                          {member.email}
                        </div>
                      </th>

                      <td data-label="Role" className="py-3 pr-4">
                        <div className="flex flex-wrap items-center gap-2">
                          {isOrgAdmin && !isSelf ? (
                            <select
                              aria-label={`Role for ${member.fullName}`}
                              disabled={isBusy}
                              value={member.role}
                              onChange={(e) => {
                                void handleUpdateMember(member, {
                                  role: e.target.value as BlackstartRole,
                                });
                              }}
                              className="rounded-lg border border-[rgba(148,163,184,0.22)] bg-obsidian px-2.5 py-1.5 text-xs text-text-primary disabled:opacity-50"
                            >
                              {BLACKSTART_ROLES.map((entry) => (
                                <option key={entry.role} value={entry.role}>
                                  {entry.role}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="font-medium text-text-primary">{member.role}</span>
                          )}

                          {member.isOrgAdmin && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-cyan-live/40 bg-cyan-live/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-live">
                              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                              <span>Admin</span>
                            </span>
                          )}
                        </div>
                      </td>

                      <td data-label="Status" className="py-3 pr-4">
                        <div
                          className={`font-semibold ${
                            isDeactivated ? "text-red-bleed" : "text-emerald-stable"
                          }`}
                        >
                          {isDeactivated ? "Deactivated" : "Active"}
                        </div>
                        <div className="mt-0.5 text-[11px] text-text-muted">
                          {member.emailVerifiedAt !== null
                            ? "Email confirmed"
                            : "Pending verification"}
                        </div>
                      </td>

                      <td data-label="Actions" className="py-3">
                        {isSelf ? (
                          <span className="text-xs text-text-muted">
                            Another admin can change your access.
                          </span>
                        ) : !isOrgAdmin ? (
                          <span className="font-mono text-[11px] text-text-muted">
                            Admin access required
                          </span>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                void handleUpdateMember(member, {
                                  isOrgAdmin: !member.isOrgAdmin,
                                });
                              }}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(148,163,184,0.22)] bg-obsidian px-2.5 py-1.5 font-mono text-[11px] text-text-primary transition-colors hover:border-cyan-live/45 disabled:opacity-50"
                            >
                              <ShieldCheck className="h-3.5 w-3.5 text-cyan-live" aria-hidden="true" />
                              <span>{member.isOrgAdmin ? "Remove admin" : "Make admin"}</span>
                            </button>

                            <button
                              type="button"
                              disabled={isBusy || isDeactivated}
                              onClick={() => {
                                void handleIssueResetLink(member);
                              }}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(148,163,184,0.22)] bg-obsidian px-2.5 py-1.5 font-mono text-[11px] text-text-primary transition-colors hover:border-cyan-live/45 disabled:opacity-50"
                            >
                              <KeyRound className="h-3.5 w-3.5 text-cyan-live" aria-hidden="true" />
                              <span>Reset link</span>
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                void handleUpdateMember(member, {
                                  deactivated: !isDeactivated,
                                });
                              }}
                              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] transition-colors disabled:opacity-50 ${
                                isDeactivated
                                  ? "border-emerald-stable/45 bg-emerald-stable/10 text-emerald-stable hover:bg-emerald-stable/20"
                                  : "border-red-bleed/45 bg-red-bleed/10 text-red-bleed hover:bg-red-bleed/20"
                              }`}
                            >
                              {isDeactivated ? (
                                <>
                                  <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Reactivate</span>
                                </>
                              ) : (
                                <>
                                  <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Deactivate</span>
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Invitations History */}
      <div className="rounded-xl border border-[rgba(148,163,184,0.14)] bg-surface/90 p-5 backdrop-blur">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-text-primary">Invitations</h2>
          <span className="font-mono text-xs text-text-muted">{invitations.length} total</span>
        </div>

        {invitations.length === 0 ? (
          <p className="py-6 text-center text-xs text-text-muted">
            No organization invitations recorded yet.
          </p>
        ) : (
          <ul className="space-y-2.5">
            {invitations.map((inv) => {
              const badgeStyle = INVITATION_STATUS_BADGE[inv.status];
              return (
                <li
                  key={inv.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[rgba(148,163,184,0.12)] bg-obsidian/80 px-4 py-3 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono font-semibold text-text-primary">{inv.email}</span>
                    <span className="text-text-muted">{inv.role}</span>
                    <span
                      className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${badgeStyle}`}
                    >
                      {inv.status}
                    </span>
                    <span className="tabular-nums-mono text-[11px] text-text-muted">
                      sent {formatManilaTimestamp(inv.createdAt)}
                    </span>
                  </div>

                  {inv.status === "pending" && isOrgAdmin && (
                    <button
                      type="button"
                      disabled={busyInviteId === inv.id}
                      onClick={() => {
                        void handleRevokeInvitation(inv);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-bleed/45 bg-red-bleed/10 px-2.5 py-1 font-mono text-[11px] text-red-bleed hover:bg-red-bleed/20 disabled:opacity-50"
                    >
                      <Ban className="h-3 w-3" aria-hidden="true" />
                      <span>Revoke</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
