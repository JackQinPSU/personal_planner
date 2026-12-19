import { describe, expect, it } from "vitest";
import {
  applicationCreateSchema,
  applicationUpdateSchema,
  contactCreateSchema,
  touchCreateSchema,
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

describe("contact create", () => {
  it("needs only a name, and blanks become null", () => {
    expect(contactCreateSchema.parse({ name: " 王小明 " })).toEqual({ name: "王小明", kind: "OTHER" });
    expect(contactCreateSchema.parse({ name: "A", company: " ", linkedinUrl: "" })).toMatchObject({
      company: null,
      linkedinUrl: null,
    });
    expect(contactCreateSchema.safeParse({ name: "  " }).success).toBe(false);
    expect(contactCreateSchema.safeParse({ name: "A", kind: "FRIEND" }).success).toBe(false);
  });

  it("accepts only web links, completing a missing scheme", () => {
    const url = (linkedinUrl: string) => contactCreateSchema.safeParse({ name: "A", linkedinUrl });
    expect(url("https://www.linkedin.com/in/a/").data?.linkedinUrl).toBe(
      "https://www.linkedin.com/in/a/"
    );
    expect(url("linkedin.com/in/a").data?.linkedinUrl).toBe("https://linkedin.com/in/a");
    expect(url("javascript:alert(1)").success).toBe(false);
    expect(url("not a url").success).toBe(false);
  });
});

describe("touch create", () => {
  const base = { date: "2026-12-18", direction: "SENT", channel: "EMAIL" };

  it("keeps Chinese, emoji and line breaks in the note", () => {
    const note = "谢谢你的帮助！🙏\n下周聊 👨‍💻";
    expect(touchCreateSchema.parse({ ...base, note }).note).toBe(note);
  });

  it("takes a real calendar day only", () => {
    expect(touchCreateSchema.safeParse(base).success).toBe(true);
    expect(touchCreateSchema.safeParse({ ...base, date: "2026-02-30" }).success).toBe(false);
    expect(touchCreateSchema.safeParse({ ...base, date: "2026-12-18T23:00:00Z" }).success).toBe(false);
    expect(touchCreateSchema.safeParse({ ...base, date: "" }).success).toBe(false);
  });

  it("rejects unknown directions and channels", () => {
    expect(touchCreateSchema.safeParse({ ...base, direction: "REPLIED" }).success).toBe(false);
    expect(touchCreateSchema.safeParse({ ...base, channel: "FAX" }).success).toBe(false);
  });
});
