"use client";

import { FormEvent, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input, Label, Textarea } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import {
  ApplicationStatus,
  PIPELINE_STAGES,
  PipelineStage,
  STATUS_OPTIONS,
  isTerminalStatus,
  statusMeta,
} from "@/lib/types";

export function AddApplicationModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (data: {
    company: string;
    role: string;
    location: string | null;
    url: string | null;
    notes: string | null;
    season: string | null;
    appliedDate: string;
    status: ApplicationStatus;
    rejectedAtStage: PipelineStage | null;
  }) => Promise<void>;
}) {
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [location, setLocation] = useState("");
  const [url, setUrl] = useState("");
  const [season, setSeason] = useState("");
  const [notes, setNotes] = useState("");
  const [appliedDate, setAppliedDate] = useState(
    () => new Date().toISOString().slice(0, 10)
  );
  const [status, setStatus] = useState<ApplicationStatus>("APPLIED");
  const [rejectedAtStage, setRejectedAtStage] = useState<PipelineStage>("APPLIED");
  const [submitting, setSubmitting] = useState(false);

  function reset() {
    setCompany("");
    setRole("");
    setLocation("");
    setUrl("");
    setSeason("");
    setNotes("");
    setAppliedDate(new Date().toISOString().slice(0, 10));
    setStatus("APPLIED");
    setRejectedAtStage("APPLIED");
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!company.trim() || !role.trim()) return;
    setSubmitting(true);
    try {
      await onCreate({
        company: company.trim(),
        role: role.trim(),
        location: location.trim() || null,
        url: url.trim() || null,
        notes: notes.trim() || null,
        season: season.trim() || null,
        appliedDate,
        status,
        rejectedAtStage: isTerminalStatus(status) ? rejectedAtStage : null,
      });
      reset();
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Add Application" width="max-w-lg">
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Company</Label>
            <Input
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Acme Corp"
              autoFocus
              required
            />
          </div>
          <div>
            <Label>Role</Label>
            <Input
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="SWE Intern"
              required
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Location</Label>
            <Input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Remote / NYC"
            />
          </div>
          <div>
            <Label>Season</Label>
            <Input
              value={season}
              onChange={(e) => setSeason(e.target.value)}
              placeholder="Summer 2027"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Applied Date</Label>
            <Input
              type="date"
              value={appliedDate}
              onChange={(e) => setAppliedDate(e.target.value)}
              required
            />
          </div>
          <div>
            <Label>Status</Label>
            <Select
              value={status}
              onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </Select>
          </div>
        </div>
        {isTerminalStatus(status) && (
          <div>
            <Label>Which stage did it end at?</Label>
            <Select
              value={rejectedAtStage}
              onChange={(e) => setRejectedAtStage(e.target.value as PipelineStage)}
            >
              {PIPELINE_STAGES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label} → {statusMeta(status).label}
                </option>
              ))}
            </Select>
          </div>
        )}
        <div>
          <Label>Job URL</Label>
          <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" />
        </div>
        <div>
          <Label>Notes</Label>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="Referral from...,  recruiter contact, etc."
          />
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? "Adding…" : "Add Application"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
