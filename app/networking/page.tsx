"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { AddContactModal, NewContact } from "@/components/networking/AddContactModal";
import { NewTouch } from "@/components/networking/AddTouchForm";
import { ContactCard } from "@/components/networking/ContactCard";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import {
  CONTACT_FILTERS,
  ContactFilter,
  contactStanding,
  matchesFilter,
} from "@/lib/contacts";
import { useContacts } from "@/lib/hooks";
import { ContactDTO } from "@/lib/types";

// The saved contact, or why it was not saved. Forms stay filled in on a
// failure, so it never costs a typed-out note.
async function postContact(
  url: string,
  data: unknown
): Promise<ContactDTO | "INVALID" | "FAILED"> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) return await res.json();
    return res.status === 400 ? "INVALID" : "FAILED";
  } catch {
    return "FAILED";
  }
}

const SAVE_FAILED = "Not saved. Check that the app is running, then try again.";

export default function NetworkingPage() {
  const { contacts, error, isLoading, mutate } = useContacts();
  const [filter, setFilter] = useState<ContactFilter>("ALL");
  const [openId, setOpenId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const today = new Date();
  const rows = contacts.map((contact) => ({
    contact,
    standing: contactStanding(contact, today),
  }));
  // The open contact stays put even when the touch just logged moves it out of
  // the current filter; it leaves once closed or the filter changes.
  const visible = rows.filter(
    (r) => matchesFilter(r.standing, filter) || r.contact.id === openId
  );

  function changeFilter(next: ContactFilter) {
    setFilter(next);
    setOpenId(null);
  }

  async function handleCreate(data: NewContact): Promise<string | null> {
    const created = await postContact("/api/contacts", data);
    if (created === "INVALID") return "Not saved. Check that the LinkedIn URL is a web address.";
    if (created === "FAILED") return SAVE_FAILED;
    mutate([...contacts, created], { revalidate: true });
    setFilter("ALL");
    setOpenId(created.id);
    return null;
  }

  async function handleAddTouch(id: string, data: NewTouch): Promise<string | null> {
    const updated = await postContact(`/api/contacts/${id}/touches`, data);
    if (updated === "INVALID") return "Not saved. Check the date.";
    if (updated === "FAILED") return SAVE_FAILED;
    mutate(
      (prev) => prev?.map((c) => (c.id === id ? updated : c)),
      { revalidate: false }
    );
    return null;
  }

  return (
    <div className="mx-auto max-w-4xl px-8 pb-24 pt-8">
      <div className="animate-enter mb-[18px] flex items-end justify-between gap-4">
        <div>
          <h1 className="font-mono text-[11px] font-semibold uppercase tracking-[0.26em] text-dim">
            Networking
          </h1>
          <p className="mt-1 font-mono text-[22px] font-semibold text-ink">
            {contacts.length} {contacts.length === 1 ? "CONTACT" : "CONTACTS"}
          </p>
          <p className="mt-1 text-[13px] text-dim">Who you are talking to, and whose move it is.</p>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <Plus size={14} />
          Add Contact
        </Button>
      </div>

      <div className="mb-5 flex flex-wrap gap-1.5">
        {CONTACT_FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => changeFilter(f.value)}
            aria-pressed={filter === f.value}
            className={cn(
              "inline-flex items-center gap-2 rounded border px-3 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.1em] transition-colors",
              filter === f.value
                ? "border-flame bg-flame/[0.12] text-flame-light"
                : "border-edge-strong bg-panel text-muted hover:text-ink"
            )}
          >
            {f.label}
            <span className="font-semibold tabular-nums">
              {rows.filter((r) => matchesFilter(r.standing, f.value)).length}
            </span>
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="py-20 text-center font-mono text-[12px] uppercase tracking-[0.1em] text-faint">
          Loading…
        </div>
      ) : error && contacts.length === 0 ? (
        <p role="alert" className="py-20 text-center text-[13px] text-danger">
          Contacts could not be loaded. Reload the page to try again.
        </p>
      ) : visible.length === 0 ? (
        <p className="py-20 text-center text-[13px] text-muted">
          {contacts.length === 0
            ? "No contacts yet. Add the first person you are talking to."
            : "No contacts match this filter."}
        </p>
      ) : (
        <div className="space-y-2">
          {visible.map(({ contact, standing }) => (
            <ContactCard
              key={contact.id}
              contact={contact}
              standing={standing}
              open={openId === contact.id}
              onToggle={() => setOpenId(openId === contact.id ? null : contact.id)}
              onAddTouch={(data) => handleAddTouch(contact.id, data)}
            />
          ))}
        </div>
      )}

      <AddContactModal open={addOpen} onClose={() => setAddOpen(false)} onCreate={handleCreate} />
    </div>
  );
}
