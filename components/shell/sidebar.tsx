"use client";

import { AccountFooter } from "./account-footer";
import { Logo } from "./logo";
import { NavList } from "./nav-list";

/** Barra lateral fixa exibida em telas grandes. */
export function Sidebar() {
  return (
    <aside className="hidden border-r border-border bg-card/50 backdrop-blur lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:w-64 lg:flex-col">
      <div className="flex h-16 shrink-0 items-center border-b border-border px-5">
        <Logo />
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <NavList />
      </div>
      <div className="shrink-0 border-t border-border p-4">
        <AccountFooter />
      </div>
    </aside>
  );
}
