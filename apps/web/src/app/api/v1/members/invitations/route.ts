import { NextResponse } from "next/server";
import { z } from "zod";
import { recordSecurityAuditEvent } from "@/lib/auth-store";
import { authorizeOrgAdminMutation } from "@/lib/member-api";
import { createOrganizationInvitation } from "@/lib/members-store";
import { AuthRoleSchema } from "@/lib/session-token";

const CreateInvitationSchema = z.object({
  email: z.email("Enter a valid corporate email address.").max(160),
  role: AuthRoleSchema,
});

export async function POST(request: Request): Promise<NextResponse> {
  const guard = await authorizeOrgAdminMutation(request, "members-invite");
  if (!guard.ok) {
    return guard.response;
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid invitation payload." }, { status: 400 });
  }

  const parsed = CreateInvitationSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { error: firstIssue ? firstIssue.message : "Invalid invitation payload." },
      { status: 400 },
    );
  }

  try {
    const created = await createOrganizationInvitation({
      organizationId: guard.session.organizationId,
      invitedByUserId: guard.session.sub,
      email: parsed.data.email,
      role: parsed.data.role,
    });

    await recordSecurityAuditEvent({
      organizationId: guard.session.organizationId,
      actorUserId: guard.session.sub,
      eventType: "member_invited",
      ipAddress: guard.clientIp,
    });

    return NextResponse.json(
      {
        invitation: created.invitation,
        invitePath: `/invite/${created.rawToken}`,
      },
      { status: 201 },
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to create invitation.";
    const status = message.toLowerCase().includes("already exists") ? 409 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
