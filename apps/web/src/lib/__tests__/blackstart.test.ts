import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { AccountDeactivatedError, authenticateUser } from "@/lib/auth-store";
import {
  calculateExcessLossBleedPhp,
  evaluateTrancheGate,
  parseHardenedEcCsv,
  runDeterministicMacroStress,
  sanitizeCell,
} from "@/lib/domain-engines";
import {
  buildErcReport,
  canonicalErcReportFigures,
  currentManilaReportPeriod,
} from "@/lib/erc-report";
import {
  createErcSignoff,
  DuplicateSignoffError,
  listErcSignoffs,
} from "@/lib/erc-signoffs-store";
import {
  createMacroRun,
  listGateEvaluations,
  listMacroRuns,
  recordGateEvaluation,
} from "@/lib/governance-store";
import {
  acceptInvitationByToken,
  consumePasswordResetToken,
  createOrganizationInvitation,
  createPasswordResetToken,
  hashOneTimeToken,
  lookupInvitationByToken,
  updateOrganizationMember,
} from "@/lib/members-store";
import {
  DEFAULT_ORGANIZATION_ID,
  ERC_CAP_CLUSTER_1_PCT,
  ERC_CAP_CLUSTER_2_PCT,
  ERC_CAP_CLUSTER_3_PCT,
} from "@/lib/ph-format";
import { PARTNER_ECS, SAMPLE_MESSY_EC_CSV } from "@/lib/ph-grid-data";
import { evaluateTranches } from "@/lib/tranche-evaluation";
import { hashConsumerAccount } from "@/lib/privacy";
import { DEFAULT_THEME, normalizeTheme } from "@/lib/theme";
import { checkRateLimit } from "@/lib/rate-limit";
import { signSessionToken, verifySessionToken } from "@/lib/session-token";

describe("Blackstart Domain & Security Engines", () => {
  it("computes unrecovered PHP bleed strictly above the ERC DSL cap", () => {
    expect(calculateExcessLossBleedPhp(18.25, 10.25, 1_000_000, 7.85)).toBe(628_000);
    expect(calculateExcessLossBleedPhp(7.5, 8.25, 1_000_000, 7.85)).toBe(0);
  });

  it("strips spreadsheet formula-injection triggers from rural EC CSV cells", () => {
    expect(sanitizeCell('=HYPERLINK("http://evil.local","10042")').sanitized).toBe(true);
    expect(sanitizeCell("+PH-EC-10043").value).toBe("PH-EC-10043");
    expect(sanitizeCell("-PH-EC-10044").value).toBe("PH-EC-10044");
    expect(sanitizeCell("@PH-EC-10045").value).toBe("PH-EC-10045");

    const parsed = parseHardenedEcCsv(SAMPLE_MESSY_EC_CSV);
    expect(parsed.rows.length).toBe(6);
    expect(parsed.sanitizedCellCount).toBe(4);
  });

  it("hashes consumer accounts deterministically with RA 10173 tenant salt", () => {
    const hash1 = hashConsumerAccount("ph-ec-10042", DEFAULT_ORGANIZATION_ID, "salt-a");
    const hash2 = hashConsumerAccount("  PH-EC-10042 ", DEFAULT_ORGANIZATION_ID, "salt-a");
    const hashOther = hashConsumerAccount("PH-EC-10042", DEFAULT_ORGANIZATION_ID, "salt-b");

    expect(hash1).toHaveLength(64);
    expect(hash1).toBe(hash2);
    expect(hash1).not.toBe(hashOther);
  });

  it("locks tranche disbursement when confidence < 95% or rolling DSL misses target", () => {
    expect(evaluateTrancheGate(91.4, 10.0, 12.0, 95.0).status).toBe("GATE_LOCKED");
    expect(evaluateTrancheGate(97.2, 14.5, 12.0, 95.0).status).toBe("GATE_LOCKED");
    expect(evaluateTrancheGate(96.8, 11.4, 12.0, 95.0).status).toBe("RELEASED");
  });

  it("reduces reserve margin and safe CAPEX ceiling under 100% Pax Silica grid tap", () => {
    const offGrid = runDeterministicMacroStress({
      fuel_shock_pct: 25,
      pax_silica_grid_tap_pct: 0,
      el_nino_hydro_derating_pct: 15,
      psa_hedging_coverage_pct: 75,
      iterations: 1000,
      seed: 42,
    });
    const fullGridTap = runDeterministicMacroStress({
      fuel_shock_pct: 25,
      pax_silica_grid_tap_pct: 100,
      el_nino_hydro_derating_pct: 15,
      psa_hedging_coverage_pct: 75,
      iterations: 1000,
      seed: 42,
    });

    expect(fullGridTap.pax_silica_draw_mw).toBe(3000);
    expect(fullGridTap.projected_reserve_margin_mw).toBeLessThan(offGrid.projected_reserve_margin_mw);
    expect(fullGridTap.safe_capex_ceiling_php).toBeLessThan(offGrid.safe_capex_ceiling_php);
    expect(fullGridTap.grid_alert_status).not.toBe("NORMAL");
  });

  it("hashes passwords with salted scrypt and verifies timing-safe matches", () => {
    const hash = hashPassword("Blackstart!2026");
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(verifyPassword("Blackstart!2026", hash)).toBe(true);
    expect(verifyPassword("WrongPassword!2026", hash)).toBe(false);
  });

  it("signs HMAC-SHA256 session tokens and rejects tampered payloads", async () => {
    const token = await signSessionToken({
      sub: "8b1e3c44-91a1-4f5b-b0f4-2135a4b10001",
      email: "ceo@meralco-blackstart.ph",
      fullName: "Elena Reyes-Santos",
      organizationId: DEFAULT_ORGANIZATION_ID,
      organizationName: "Meralco",
      role: "CEO Portfolio View",
    });

    const verified = await verifySessionToken(token);
    expect(verified?.email).toBe("ceo@meralco-blackstart.ph");

    const tampered = `${token.slice(0, -4)}AAAA`;
    expect(await verifySessionToken(tampered)).toBeNull();
  });

  it("enforces sliding-window IP rate limits", () => {
    const key = "test-rate-limit-key";
    expect(checkRateLimit(key, 2, 10_000, 1000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 10_000, 2000).allowed).toBe(true);
    const blocked = checkRateLimit(key, 2, 10_000, 3000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("hashes one-time invitation and reset tokens as 64-char SHA-256 hex", () => {
    const digest = hashOneTimeToken("sample-blackstart-invite-token");
    expect(digest).toMatch(/^[0-9a-f]{64}$/);
    expect(digest).toBe(hashOneTimeToken("sample-blackstart-invite-token"));
    expect(digest).not.toBe(hashOneTimeToken("other-token"));
  });

  it("manages invitations, member roles, deactivation, and single-use password resets", async () => {
    const adminId = "8b1e3c44-91a1-4f5b-b0f4-2135a4b10001";
    const inviteeEmail = "lineman-qa@meralco-blackstart.ph";

    const created = await createOrganizationInvitation({
      organizationId: DEFAULT_ORGANIZATION_ID,
      invitedByUserId: adminId,
      email: inviteeEmail,
      role: "Field Auditor",
    });
    expect(created.invitation.status).toBe("pending");

    const lookedUp = await lookupInvitationByToken(created.rawToken);
    expect(lookedUp?.invitation.email).toBe(inviteeEmail);
    expect(lookedUp?.invitation.status).toBe("pending");

    const acceptedUser = await acceptInvitationByToken({
      rawToken: created.rawToken,
      fullName: "QA Field Lineman",
      password: "FieldUser!2026",
    });
    expect(acceptedUser.email).toBe(inviteeEmail);
    expect(acceptedUser.emailVerifiedAt).not.toBeNull();

    // Duplicate invitation for active member must fail
    await expect(
      createOrganizationInvitation({
        organizationId: DEFAULT_ORGANIZATION_ID,
        invitedByUserId: adminId,
        email: inviteeEmail,
        role: "EC General Manager",
      }),
    ).rejects.toThrow(/already exists/i);

    // Self-modification guard
    await expect(
      updateOrganizationMember({
        organizationId: DEFAULT_ORGANIZATION_ID,
        actorUserId: adminId,
        targetUserId: adminId,
        isOrgAdmin: false,
      }),
    ).rejects.toThrow(/Another admin must change your access/i);

    // Role & admin toggle + deactivation blocks login
    const promoted = await updateOrganizationMember({
      organizationId: DEFAULT_ORGANIZATION_ID,
      actorUserId: adminId,
      targetUserId: acceptedUser.id,
      role: "EC General Manager",
      isOrgAdmin: true,
    });
    expect(promoted.role).toBe("EC General Manager");
    expect(promoted.isOrgAdmin).toBe(true);

    const deactivated = await updateOrganizationMember({
      organizationId: DEFAULT_ORGANIZATION_ID,
      actorUserId: adminId,
      targetUserId: acceptedUser.id,
      deactivated: true,
    });
    expect(deactivated.deactivatedAt).not.toBeNull();

    await expect(authenticateUser(inviteeEmail, "FieldUser!2026")).rejects.toBeInstanceOf(
      AccountDeactivatedError,
    );

    // Reactivate, issue reset link, consume it, and verify new password authenticates
    await updateOrganizationMember({
      organizationId: DEFAULT_ORGANIZATION_ID,
      actorUserId: adminId,
      targetUserId: acceptedUser.id,
      deactivated: false,
    });

    const reset = await createPasswordResetToken({
      organizationId: DEFAULT_ORGANIZATION_ID,
      actorUserId: adminId,
      targetUserId: acceptedUser.id,
    });
    await consumePasswordResetToken({
      rawToken: reset.rawToken,
      newPassword: "RotatedPass!2026",
    });

    expect(await authenticateUser(inviteeEmail, "FieldUser!2026")).toBeNull();
    const reauthed = await authenticateUser(inviteeEmail, "RotatedPass!2026");
    expect(reauthed?.email).toBe(inviteeEmail);
  });

  it("builds deterministic ERC segregation report, enforces collection gate, and produces stable canonical figures", () => {
    const report = buildErcReport();
    expect(report.rows).toHaveLength(3);
    expect(report.topFeeders).toHaveLength(10);
    expect(report.tranches).toHaveLength(7);
    expect(report.portfolioDsl).toBeGreaterThan(14);
    expect(report.lockedAllocation).toBeGreaterThan(0);

    expect(canonicalErcReportFigures("2026-12")).toBe(canonicalErcReportFigures("2026-12"));
    expect(currentManilaReportPeriod(new Date("2026-12-12T03:00:00Z"))).toBe("2026-12");

    const collectionGate = evaluateTrancheGate(97.0, 11.0, 12.0, 95.0, {
      collectionEfficiencyPct: 91.0,
      minCollectionEfficiencyPct: 95.0,
    });
    expect(collectionGate.status).toBe("GATE_LOCKED");
    expect(collectionGate.reasons.some((reason) => reason.includes("Collection Efficiency"))).toBe(true);
  });

  it("records append-only ERC sign-offs and rejects duplicate slot signatures per period", async () => {
    const digest = createHash("sha256")
      .update(canonicalErcReportFigures("2026-12"), "utf8")
      .digest("hex");
    expect(digest).toMatch(/^[0-9a-f]{64}$/);

    const created = await createErcSignoff({
      organizationId: DEFAULT_ORGANIZATION_ID,
      reportPeriod: "2026-12",
      slot: "PREPARED",
      signerUserId: "8b1e3c44-91a1-4f5b-b0f4-2135a4b10002",
      signerName: "Marco Villanueva",
      signerRole: "Field Auditor",
      reportDigest: digest,
      ipAddress: "127.0.0.1",
    });
    expect(created.slot).toBe("PREPARED");

    const listed = await listErcSignoffs(DEFAULT_ORGANIZATION_ID, "2026-12");
    expect(listed).toHaveLength(1);
    expect(listed[0]?.reportDigest).toBe(digest);

    await expect(
      createErcSignoff({
        organizationId: DEFAULT_ORGANIZATION_ID,
        reportPeriod: "2026-12",
        slot: "PREPARED",
        signerUserId: "8b1e3c44-91a1-4f5b-b0f4-2135a4b10002",
        signerName: "Marco Villanueva",
        signerRole: "Field Auditor",
        reportDigest: digest,
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toBeInstanceOf(DuplicateSignoffError);
  });

  it("enforces memo-aligned ERC Cluster 1/2/3 caps and Luzon coordinates on PARTNER_ECS", () => {
    expect(ERC_CAP_CLUSTER_1_PCT).toBe(12.0);
    expect(ERC_CAP_CLUSTER_2_PCT).toBe(10.25);
    expect(ERC_CAP_CLUSTER_3_PCT).toBe(8.25);

    const soreco = PARTNER_ECS.find((ec) => ec.ecCode === "SORECO-II");
    expect(soreco?.ercCluster).toBe("Cluster 2");
    expect(soreco?.ercCapPct).toBe(ERC_CAP_CLUSTER_2_PCT);

    for (const ec of PARTNER_ECS) {
      expect(["Cluster 1", "Cluster 2", "Cluster 3"]).toContain(ec.ercCluster);
      expect(ec.latitude).toBeGreaterThan(12.0);
      expect(ec.latitude).toBeLessThan(17.0);
      expect(ec.longitude).toBeGreaterThan(120.0);
      expect(ec.longitude).toBeLessThan(125.0);
    }
  });

  it("evaluates JV tranches consistently under live, confidence, and collection overrides", () => {
    const live = evaluateTranches({ confidenceOverride: null, collectionOverride: null });
    expect(live).toHaveLength(7);
    expect(live.some((row) => row.gate.status === "RELEASED")).toBe(true);
    expect(live.some((row) => row.gate.status === "GATE_LOCKED")).toBe(true);

    const lowConfidence = evaluateTranches({ confidenceOverride: 89.5, collectionOverride: null });
    expect(lowConfidence.every((row) => row.gate.status === "GATE_LOCKED")).toBe(true);

    const lowCollection = evaluateTranches({ confidenceOverride: 97.5, collectionOverride: 91.5 });
    expect(lowCollection.every((row) => row.gate.status === "GATE_LOCKED")).toBe(true);
    expect(
      lowCollection.every((row) =>
        row.gate.reasons.some((reason) => reason.includes("Collection Efficiency")),
      ),
    ).toBe(true);
  });

  it("persists and lists macro stress scenario runs scoped by tenant", async () => {
    const params = {
      fuel_shock_pct: 24,
      pax_silica_grid_tap_pct: 60,
      el_nino_hydro_derating_pct: 20,
      psa_hedging_coverage_pct: 70,
      iterations: 1000,
      seed: 42,
    };
    const simResult = runDeterministicMacroStress(params);

    const created = await createMacroRun({
      organizationId: DEFAULT_ORGANIZATION_ID,
      label: "Q4 Stress Baseline",
      params,
      result: simResult,
      createdBy: "8b1e3c44-91a1-4f5b-b0f4-2135a4b10001",
      createdByName: "Elena Reyes-Santos",
    });

    expect(created.label).toBe("Q4 Stress Baseline");
    expect(created.paxSilicaDrawMw).toBe(simResult.pax_silica_draw_mw);

    const runs = await listMacroRuns(DEFAULT_ORGANIZATION_ID, 10);
    expect(runs[0]?.id).toBe(created.id);
    expect(runs[0]?.capexP50Php).toBe(simResult.capex_p50_php);
  });

  it("records grouped tranche gate evaluations and computes release/lock totals", async () => {
    const simulated = evaluateTranches({ confidenceOverride: 97.5, collectionOverride: 91.5 });
    const evaluation = await recordGateEvaluation({
      organizationId: DEFAULT_ORGANIZATION_ID,
      tranches: simulated,
      scenario: "SIMULATED",
      scenarioNote: "Collection floor breach test",
      decidedBy: "8b1e3c44-91a1-4f5b-b0f4-2135a4b10001",
      decidedByName: "Elena Reyes-Santos",
    });

    expect(evaluation.scenario).toBe("SIMULATED");
    expect(evaluation.releasedCount).toBe(0);
    expect(evaluation.lockedCount).toBe(simulated.length);
    expect(evaluation.lockedPhp).toBeGreaterThan(0);

    const list = await listGateEvaluations(DEFAULT_ORGANIZATION_ID, 10);
    expect(list[0]?.evaluationId).toBe(evaluation.evaluationId);
    expect(list[0]?.rows).toHaveLength(simulated.length);
  });

  it("defaults to dark (black) theme and normalizes valid light/dark values", () => {
    expect(DEFAULT_THEME).toBe("dark");
    expect(normalizeTheme(null)).toBe("dark");
    expect(normalizeTheme(undefined)).toBe("dark");
    expect(normalizeTheme("invalid")).toBe("dark");
    expect(normalizeTheme("dark")).toBe("dark");
    expect(normalizeTheme("light")).toBe("light");
  });
});
