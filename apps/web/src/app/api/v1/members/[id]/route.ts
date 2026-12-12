import { NextResponse } from "next/server";
import { z } from "zod";
import { recordSecurityAuditEvent } from "@/lib/auth-store";
import { authorizeOrgAdminMutation, UuidParamSchema } from "@/lib/member-api";
import { updateOrganizationMember } from "@/lib/members-store";
import { AuthRoleSchema } from "@/lib/session-token";

const UpdateMemberSchema = z
  .object({
    role: AuthRoleSchema.optional(),
    isOrgAdmin: z.boolean().optional(),
    deactivated: z.boolean().optional(),
  })
  .refine(
    (val) =>
      val.role !== undefined || val.isOrgAdmin !== undefined || val.deactivated !== undefined,
    { message: "Specify a role, admin status, or activation change." },
  );

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const guard = await authorizeOrgAdminMutation(request, "members-update");
  if (!guard.ok) {
    return guard.response;
  }

  const { id } = await context.params;
  const parsedId = UuidParamSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid member ID." }, { status: 400 });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid member update payload." }, { status: 400 });
  }

  const parsed = UpdateMemberSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { error: firstIssue ? firstIssue.message : "Invalid member update payload." },
      { status: 400 },
    );
  }

  try {
    const member = await updateOrganizationMember({
      organizationId: guard.session.organizationId,
      actorUserId: guard.session.sub,
      targetUserId: parsedId.data,
      ...(parsed.data.role !== undefined ? { role: parsed.data.role } : {}),
      ...(parsed.data.isOrgAdmin !== undefined ? { isOrgAdmin: parsed.data.isOrgAdmin } : {}),
      ...(parsed.data.deactivated !== undefined ? { deactivated: parsed.data.deactivated } : {}),
    });

    await recordSecurityAuditEvent({
      organizationId: guard.session.organizationId,
      actorUserId: guard.session.sub,
      eventType: "member_access_updated",
      ipAddress: guard.clientIp,
    });

    return NextResponse.json({ member }, { status: 200 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to update member.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
