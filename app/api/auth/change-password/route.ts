import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import bcrypt from "bcryptjs";
import { authOptions } from "@/lib/auth";
import { getUserById, updateUser } from "@/lib/db";
import { isLimited, record, clear } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // 5 wrong current-password guesses per 15 minutes (protects a hijacked session)
  const limitKey = `chgpw:${session.user.id}`;
  if (!(await isLimited(limitKey, 5, 900)).allowed) {
    return NextResponse.json({ error: "Too many incorrect attempts. Please try again in 15 minutes." }, { status: 429 });
  }

  const { currentPassword, newPassword } = await req.json();
  if (!currentPassword || !newPassword) {
    return NextResponse.json({ error: "Both passwords are required" }, { status: 400 });
  }
  if (newPassword.length < 8) {
    return NextResponse.json({ error: "New password must be at least 8 characters" }, { status: 400 });
  }

  const user = await getUserById(session.user.id);
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const isValid = await bcrypt.compare(currentPassword, user.password);
  if (!isValid) {
    await record(limitKey, 900);
    return NextResponse.json({ error: "Current password is incorrect" }, { status: 400 });
  }
  await clear(limitKey);

  const hashed = await bcrypt.hash(newPassword, 10);
  await updateUser(session.user.id, { password: hashed, mustChangePassword: false });

  return NextResponse.json({ success: true });
}
