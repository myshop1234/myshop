import { getIronSession, type IronSession } from "iron-session";
import { cookies } from "next/headers";

export interface SessionData {
  operatorId: string;
  operatorName: string;
  isLoggedIn: boolean;
}

export function getSessionOptions() {
  const isProduction = process.env.NODE_ENV === "production";
  const forceInsecure = process.env.POS_INSECURE_COOKIES === "true";
  return {
    password: process.env.POS_COOKIE_SECRET!,
    cookieName: "pos_session",
    cookieOptions: {
      secure: forceInsecure ? false : isProduction,
      httpOnly: true,
      sameSite: "lax" as const,
      maxAge: 12 * 60 * 60, // 12 hours
    },
  };
}

export async function getSession(): Promise<IronSession<SessionData>> {
  const cookieStore = await cookies();
  return getIronSession<SessionData>(cookieStore, getSessionOptions());
}

export async function getValidSession(): Promise<SessionData | null> {
  const session = await getSession();
  if (!session.isLoggedIn || !session.operatorId) return null;
  return session as SessionData;
}
