"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { editorFetch } from "@/components/editor/client-api";

// The editor sign-in form (SPEC-FE §6, plan Task 34): one editor, one
// password, posted to `POST /api/editor/login`. A correct password seals
// the cf_session cookie (httpOnly, seven days) and issues the cf_csrf
// double-submit token every later mutation echoes; a wrong one sets
// nothing, and the designed error copy says so.

type LoginResponse = { ok: true; csrfToken: string };

export function LoginForm({ className }: { className?: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<string | null>(null);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus(null);
    const signing = editorFetch<LoginResponse>("/api/editor/login", {
      method: "POST",
      body: JSON.stringify({ password }),
    });
    toast.promise(signing, {
      loading: "Signing in…",
      success: "Signed in.",
      error: (error: Error) => error.message,
    });
    signing
      .then(() => {
        setStatus(
          "Signed in: the session cookie is sealed for seven days.",
        );
        router.push("/editor/watchlist");
        router.refresh();
      })
      .catch((error: Error) => setStatus(error.message));
  };

  return (
    <form data-testid="login-form" onSubmit={submit} className={className}>
      <Field>
        <FieldLabel htmlFor="cf-editor-password">Editor password</FieldLabel>
        <FieldDescription>
          Signing in seals the session cookie (httpOnly, seven days) and
          issues the CSRF token every mutation echoes back. A wrong password
          sets nothing.
        </FieldDescription>
        <Input
          id="cf-editor-password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </Field>
      <div className="mt-4 flex items-center gap-3">
        <Button type="submit">Sign in</Button>
        <p
          aria-live="polite"
          data-testid="login-status"
          className="text-sm text-foreground-subtle"
        >
          {status}
        </p>
      </div>
    </form>
  );
}
