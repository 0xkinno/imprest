"use client";

import { CapsuleNav } from "@/components/CapsuleNav";
import { Brand } from "@/components/Brand";
import { useApp } from "@/lib/app-state";
import { ModeToggle } from "@/components/ModeToggle";

export function AppNav() {
  const app = useApp();
  return (
    <CapsuleNav
      brand={<Brand />}
      tools={<ModeToggle />}
      links={[
        { href: "/book", label: "Owner book" },
        { href: "/break", label: "Try to break it" },
        { href: "/explore", label: "Two-minute tour" },
      ]}
      wallet={{
        status: app.status,
        address: app.address,
        onConnect: () => void app.connect(),
        onDisconnect: app.disconnect,
      }}
    />
  );
}
