"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getDb } from "@/lib/mongodb";
import { createSession, deleteSession, encrypt, decrypt } from "@/lib/session";
import bcrypt from "bcryptjs";

export type AuthState = {
  error?: string;
  info?: string;
} | null;

// ── Sign Up ───────────────────────────────────────────────────

export async function signUp(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const name = (formData.get("name") as string)?.trim();
  const email = (formData.get("email") as string)?.trim().toLowerCase();
  const password = formData.get("password") as string;

  if (!name) return { error: "Name is required." };
  if (!email || !password) {
    return { error: "Email and password are required." };
  }
  if (password.length < 6) {
    return { error: "Password must be at least 6 characters." };
  }

  let success = false;
  try {
    const db = (await getDb()) as any;
    
    // Check if user already exists
    const existingUser = await db.collection("users").findOne({ email });
    if (existingUser) {
      return { error: "An account with this email already exists." };
    }

    // Create new user
    const userId = crypto.randomUUID();
    const hashedPassword = bcrypt.hashSync(password, 10);
    const now = Date.now();

    await db.collection("users").insertOne({
      _id: userId,
      name,
      email,
      password: hashedPassword,
      createdAt: now,
      updatedAt: now,
    });

    // Create session
    await createSession(userId, email, name);
    success = true;
  } catch (err) {
    console.error("Sign up error:", err);
    return { error: err instanceof Error ? err.message : "An unexpected error occurred during signup." };
  }

  if (success) {
    redirect("/");
  }
  return null;
}

// ── Sign In ───────────────────────────────────────────────────

export async function signIn(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = (formData.get("email") as string)?.trim().toLowerCase();
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { error: "Email and password are required." };
  }

  let success = false;
  try {
    const db = (await getDb()) as any;
    const user = await db.collection("users").findOne({ email });

    if (!user || !user.password) {
      return { error: "Incorrect email or password." };
    }

    const isPasswordValid = bcrypt.compareSync(password, user.password);
    if (!isPasswordValid) {
      return { error: "Incorrect email or password." };
    }

    // Create session
    await createSession(user._id, user.email, user.name);
    success = true;
  } catch (err) {
    console.error("Sign in error:", err);
    return { error: err instanceof Error ? err.message : "An unexpected database or network error occurred." };
  }

  if (success) {
    redirect("/");
  }
  return null;
}

// ── Sign Out ──────────────────────────────────────────────────

export async function signOut(): Promise<void> {
  await deleteSession();
  redirect("/login");
}

// ── Forgot Password ──────────────────────────────────────────

export async function forgotPassword(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = (formData.get("email") as string)?.trim().toLowerCase();

  if (!email) {
    return { error: "Email is required." };
  }

  try {
    const db = (await getDb()) as any;
    const user = await db.collection("users").findOne({ email });

    if (!user) {
      // Return standard message to prevent enumeration
      return {
        info: "If that email exists, we sent a password reset link. Click it to reset your password.",
      };
    }

    // Generate short-lived reset token (valid for 15 mins)
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    const resetToken = await encrypt({ userId: user._id, email: user.email, purpose: "password_reset", expires: expiresAt.getTime() });

    const cookieStore = await cookies();
    cookieStore.set("reset_token", resetToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      expires: expiresAt,
      path: "/",
    });

    console.log(`\n🔑  [DEMO ONLY] Password Reset Link: /reset-password\n`);

    return {
      info: "Demo Reset link generated! You can now navigate to /reset-password directly to set a new password.",
    };
  } catch (err) {
    console.error("Forgot password error:", err);
    return { error: err instanceof Error ? err.message : "An unexpected database/network error occurred." };
  }
}

// ── Reset Password ───────────────────────────────────────────

export async function resetPassword(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const password = formData.get("password") as string;
  const confirmPassword = formData.get("confirmPassword") as string;

  if (!password || !confirmPassword) {
    return { error: "Both password fields are required." };
  }

  if (password.length < 6) {
    return { error: "Password must be at least 6 characters." };
  }

  if (password !== confirmPassword) {
    return { error: "Passwords do not match." };
  }

  let success = false;
  try {
    const cookieStore = await cookies();
    const resetToken = cookieStore.get("reset_token")?.value;
    if (!resetToken) {
      return { error: "Reset token expired or invalid. Please try again." };
    }

    const payload = await decrypt(resetToken);
    if (!payload || payload.purpose !== "password_reset") {
      return { error: "Invalid reset token." };
    }

    const db = (await getDb()) as any;
    const hashedPassword = bcrypt.hashSync(password, 10);

    await db.collection("users").updateOne(
      { _id: payload.userId },
      { $set: { password: hashedPassword, updatedAt: Date.now() } }
    );

    // Delete the reset token cookie
    cookieStore.delete("reset_token");

    // Sign the user in directly after resetting password
    const user = await db.collection("users").findOne({ _id: payload.userId });
    if (user) {
      await createSession(user._id, user.email, user.name);
    }
    success = true;
  } catch (err) {
    console.error("Reset password error:", err);
    return { error: err instanceof Error ? err.message : "An unexpected error occurred during password reset." };
  }

  if (success) {
    redirect("/");
  }
  return null;
}
