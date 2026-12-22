"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { FloofHeader } from "./FloofHeader";
import { FloofFooter } from "./FloofFooter";
import { FloofCartDrawer } from "./FloofCartDrawer";
import { FloofQuickViewModal } from "./FloofQuickViewModal";
import { FloofPreloader } from "./FloofPreloader";
import { PageTransition } from "@/components/animation/PageTransition";
import { CinematicScrollBar } from "@/components/animation/CinematicScrollBar";
import { RetroCursorAndPopups } from "@/components/animation/RetroCursorAndPopups";

export function StorefrontChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const isAdmin = pathname.startsWith("/admin");

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-floof-cream floof-grain text-floof-brown">
      <RetroCursorAndPopups />
      <CinematicScrollBar />
      <FloofPreloader />
      <FloofHeader />
      <main className="flex-1 flex flex-col">
        <PageTransition key={pathname}>{children}</PageTransition>
      </main>
      <FloofFooter />
      <FloofCartDrawer />
      <FloofQuickViewModal />
    </div>
  );
}
