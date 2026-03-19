"use client";

import { useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "../lib/supabase-browser";

type SessionUser = {
  email?: string;
};

export default function AuthPanel() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [user, setUser] = useState<SessionUser | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [configError, setConfigError] = useState("");

  useEffect(() => {
    let mounted = true;
    try {
      const client = getSupabaseBrowserClient();
      client.auth.getSession().then(({ data }) => {
        if (!mounted) return;
        setUser(data.session?.user ?? null);
      });
      const { data } = client.auth.onAuthStateChange((_event, session) => {
        if (!mounted) return;
        setUser(session?.user ?? null);
      });
      return () => {
        mounted = false;
        data.subscription.unsubscribe();
      };
    } catch (error) {
      if (mounted) setConfigError((error as Error).message);
      return () => {
        mounted = false;
      };
    }
  }, []);

  async function handleSignIn() {
    if (!email || !password) {
      setMessage("Please enter email and password");
      return;
    }
    setLoading(true);
    setMessage("");
    try {
      const client = getSupabaseBrowserClient();
      const { error } = await client.auth.signInWithPassword({
        email,
        password
      });
      if (error) throw error;
      setMessage("Sign in successful");
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function signOut() {
    setLoading(true);
    try {
      const client = getSupabaseBrowserClient();
      await client.auth.signOut();
    } finally {
      setLoading(false);
    }
  }

  if (configError) {
    return <div className="auth-box">Set NEXT_PUBLIC_SUPABASE_* in .env.local</div>;
  }

  return (
    <div className="auth-box">
      {user ? (
        <>
          <div className="auth-line">{user.email}</div>
          <button className="btn" onClick={signOut} disabled={loading}>
            Sign out
          </button>
        </>
      ) : (
        <>
          <input
            className="input"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            className="input"
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button className="btn" onClick={handleSignIn} disabled={loading}>
            Sign in
          </button>
          {message ? <div className="auth-line">{message}</div> : null}
        </>
      )}
    </div>
  );
}
