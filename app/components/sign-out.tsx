"use client";

import { Button } from "@heroui/react";
import { LogOut } from "lucide-react";
import { useState } from "react";
import { messages, type Locale } from "@/lib/i18n";

export function SignOut({ locale = "en", returnTo = "/" }: { locale?: Locale; returnTo?: string }) {
  const text = messages[locale].school;
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signOut() {
    setPending(true);
    setFailed(false);
    try {
      const response = await fetch("/api/auth/sign-out", { method: "POST" });
      if (!response.ok) throw new Error("Sign-out failed");
      // A fresh document discards the router and query caches after the session changes.
      window.location.assign(returnTo);
    } catch {
      setFailed(true);
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col items-end">
      <Button variant="ghost" className="min-h-11" isPending={pending} onPress={() => void signOut()}>
        <LogOut size={16} aria-hidden="true" /> {text.signOut}
      </Button>
      {failed && <span role="alert" className="text-xs text-danger">{text.signOutError}</span>}
    </div>
  );
}
