import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import {
  isCurrentUserOrgAdmin,
  listOrganizationMembersAndInvitations,
} from "@/lib/members-store";

export async function GET(): Promise<NextResponse> {
  const session = await getServerSession();
  if (session === null) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const [isOrgAdmin, roster] = await Promise.all([
      isCurrentUserOrgAdmin(session.sub, session.organizationId, session.isOrgAdmin),
      listOrganizationMembersAndInvitations(session.organizationId),
    ]);

    return NextResponse.json(
      {
        storageMode: roster.storageMode,
        currentUserId: session.sub,
        isOrgAdmin,
        members: roster.members,
        invitations: roster.invitations,
      },
      { status: 200 },
    );
  } catch (error: unknown) {
    console.error("Failed to list members:", error);
    return NextResponse.json(
      { error: "Unable to load organization members." },
      { status: 500 },
    );
  }
}
