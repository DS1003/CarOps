import { NextResponse } from "next/server";
import { getSession, getRoleLabel } from "@/lib/auth";

export async function GET() {
    const session = await getSession();

    if (!session) {
        return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    return NextResponse.json({
        authenticated: true,
        user: {
            ...session.user,
            roleLabel: getRoleLabel(session.user.role),
        },
        expires: session.expires,
    });
}
