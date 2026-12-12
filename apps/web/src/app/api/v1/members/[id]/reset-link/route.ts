import { NextResponse } from "next/server";
import { recordSecurityAuditEvent } from "@/lib/auth-store";
import { authorizeOrgAdminMutation, UuidParamSchema } from "@/lib/member-api";
import { createPasswordResetToken } from "@/lib/members-store";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const guard = await authorizeOrgAdminMutation(request, "members-reset-link");
  if (!guard.ok) {
    return guard.response;
  }

  const { id } = await context.params;
  const parsedId = UuidParamSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid member ID." }, { status: 400 });
  }

  try {
    const issued = await createPasswordResetToken({
      organizationId: guard.session.organizationId,
      actorUserId: guard.session.sub,
      targetUserId: parsedId.data,
    });

    await recordSecurityAuditEvent({
      organizationId: guard.session.organizationId,
      actorUserId: guard.session.sub,
      eventType: "member_reset_link_issued",
      ipAddress: guard.clientIp,
    });

    return NextResponse.json(
      {
        resetPath: `/reset-password/${issued.rawToken}`,
        expiresAt: issued.expiresAt,
        targetEmail: issued.targetEmail,
      },
      { status: 201 },
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to issue reset link.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
