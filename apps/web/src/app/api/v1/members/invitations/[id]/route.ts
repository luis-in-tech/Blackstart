import { NextResponse } from "next/server";
import { recordSecurityAuditEvent } from "@/lib/auth-store";
import { authorizeOrgAdminMutation, UuidParamSchema } from "@/lib/member-api";
import { revokeOrganizationInvitation } from "@/lib/members-store";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const guard = await authorizeOrgAdminMutation(request, "members-revoke-invite");
  if (!guard.ok) {
    return guard.response;
  }

  const { id } = await context.params;
  const parsedId = UuidParamSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid invitation ID." }, { status: 400 });
  }

  try {
    const invitation = await revokeOrganizationInvitation({
      organizationId: guard.session.organizationId,
      invitationId: parsedId.data,
    });

    await recordSecurityAuditEvent({
      organizationId: guard.session.organizationId,
      actorUserId: guard.session.sub,
      eventType: "invitation_revoked",
      ipAddress: guard.clientIp,
    });

    return NextResponse.json({ invitation }, { status: 200 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to revoke invitation.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
