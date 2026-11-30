import { describe, expect, it } from "vitest";
import {
  applicationCreateSchema,
  applicationUpdateSchema,
} from "@/lib/validation";

// A PATCH must only carry the fields the client sent; defaults belong to create.
describe("update schemas don't inject create defaults", () => {
  it("application update leaves status and priority alone", () => {
    expect(applicationUpdateSchema.parse({ priority: "HIGH" })).toEqual({ priority: "HIGH" });
    expect(applicationUpdateSchema.parse({ rejectedAtStage: "OA" })).toEqual({
      rejectedAtStage: "OA",
    });
    expect(applicationUpdateSchema.parse({ status: "OA" })).toEqual({ status: "OA" });
  });

  it("create still applies defaults", () => {
    const app = applicationCreateSchema.parse({ company: "A", role: "B", appliedDate: "2026-10-05" });
    expect(app.status).toBe("APPLIED");
    expect(app.priority).toBe("MEDIUM");
  });
});
