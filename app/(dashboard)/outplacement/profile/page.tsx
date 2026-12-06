"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function MyProfileRedirect() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated") { router.push("/login"); return; }
    if (status === "authenticated" && session?.user?.id) {
      router.replace(`/outplacement/admin/users/${session.user.id}`);
    }
  }, [status, session]);

  return (
    <div className="flex h-64 items-center justify-center">
      <p className="text-sm text-muted-foreground">Loading your profile…</p>
    </div>
  );
}
