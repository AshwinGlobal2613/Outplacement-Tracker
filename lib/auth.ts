import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { getUserByEmail, updateUser } from "./db";
import type { User } from "./types";
import { isLimited, record, clear, clientIp } from "./rate-limit";

// Login attempts: 5 failures per email+address, 30 per address, 25 per email (slow distributed guessing)
const LOGIN_WINDOW = 15 * 60;
const EMAIL_WINDOW = 60 * 60;

// Dev fallback: reads from data/db.json when Supabase is unavailable locally
async function getUserByEmailLocal(email: string): Promise<User | undefined> {
  try {
    const fs = await import("fs");
    const path = await import("path");
    const dbPath = path.join(process.cwd(), "data", "db.json");
    const raw = fs.readFileSync(dbPath, "utf-8");
    const db = JSON.parse(raw) as { users: User[] };
    return db.users.find((u) => u.email === email);
  } catch {
    return undefined;
  }
}

declare module "next-auth" {
  interface User {
    role?: string;
    clientCompany?: string;
    candidateId?: string;
    mustChangePassword?: boolean;
  }
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      role?: string;
      clientCompany?: string;
      candidateId?: string;
      mustChangePassword?: boolean;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: string;
    clientCompany?: string;
    candidateId?: string;
    mustChangePassword?: boolean;
  }
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, req) {
        if (!credentials?.email || !credentials?.password) return null;
        const email = credentials.email.trim().toLowerCase();
        const ip = clientIp((req?.headers ?? {}) as Record<string, string | string[] | undefined>);
        const pairKey = `login:${email}:${ip}`, ipKey = `login-ip:${ip}`, emailKey = `login-email:${email}`;
        const limits = await Promise.all([
          isLimited(pairKey, 5, LOGIN_WINDOW),
          isLimited(ipKey, 30, LOGIN_WINDOW),
          isLimited(emailKey, 25, EMAIL_WINDOW),
        ]);
        if (limits.some((l) => !l.allowed)) throw new Error("RATE_LIMITED");
        const fail = async () => {
          await Promise.all([record(pairKey, LOGIN_WINDOW), record(ipKey, LOGIN_WINDOW), record(emailKey, EMAIL_WINDOW)]);
          return null;
        };
        let user: User | null | undefined;
        try {
          user = await getUserByEmail(credentials.email);
        } catch {
          if (process.env.NODE_ENV === "development") {
            user = await getUserByEmailLocal(credentials.email) ?? null;
          }
        }
        if (!user && process.env.NODE_ENV === "development") {
          // Supabase returned null (no error) — also try local JSON in dev
          user = await getUserByEmailLocal(credentials.email) ?? null;
        }
        if (!user) return fail();
        const isValid = await bcrypt.compare(credentials.password, user.password);
        if (!isValid) return fail();
        if (user.disabled) return null;
        await Promise.all([clear(pairKey), clear(emailKey)]);
        const mustChange = user.mustChangePassword ?? false;
        // Clear invite-pending flag in DB immediately on login so admin sees "Active"
        // We still pass mustChange=true in the token so the UI redirects to change-password
        if (mustChange) {
          updateUser(user.id, { mustChangePassword: false }).catch((err) =>
            console.error("[auth] clearMustChangePassword:", err)
          );
        }
        return { id: user.id, name: user.name, email: user.email, role: user.role, clientCompany: user.clientCompany, candidateId: user.candidateId, mustChangePassword: mustChange };
      },
    }),
  ],
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.clientCompany = user.clientCompany;
        token.candidateId = user.candidateId;
        token.mustChangePassword = user.mustChangePassword;
      }
      return token;
    },
    session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
        session.user.clientCompany = token.clientCompany as string | undefined;
        session.user.candidateId = token.candidateId as string | undefined;
        session.user.mustChangePassword = token.mustChangePassword;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET || "outplacement-tracker-secret-key-2026",
};
