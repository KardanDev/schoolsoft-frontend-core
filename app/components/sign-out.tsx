"use client";

import { Button } from "@heroui/react";
import { LogOut } from "lucide-react";
import { useState } from "react";

export function SignOut() {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signOut() {
    setPending(true);
    setFailed(false);
    try {
      const response = await fetch("/api/auth/sign-out", { method: "POST" });
      if (!response.ok) throw new Error("Sign-out failed");
      // A fresh document discards the router and query caches after the session changes.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/");
    } catch {
      setFailed(true);
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col items-end">
      <Button variant="ghost" size="sm" isPending={pending} onPress={() => void signOut()}>
        <LogOut size={16} aria-hidden="true" /> Sign out
      </Button>
      {failed && <span role="alert" className="text-xs text-danger">Could not sign out. Try again.</span>}
    </div>
  );
}
