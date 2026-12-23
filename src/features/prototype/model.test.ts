import { describe, expect, it } from "vitest";
import {
  initialState,
  inquiryView,
  PROJECT_QUESTIONS,
  stateSchema,
  transition,
  type State,
} from "./model";
const time = "2026-11-03T10:00:00.000Z";
function as(state: State, id: string) {
  return transition(state, { type: "select_person", id });
}
function submitted() {
  const s = as(initialState(), "candidate-anna");
  return transition(
    s,
    {
      type: "submit",
      jobId: s.jobs[0].id,
      notes: "Original notes",
      generated: "Generated copy",
      answer: "Approved application with sufficient context.",
      consent: true,
    },
    time,
    "application-anna",
  );
}
describe("coherent browser scenario", () => {
  it("requires approval and prevents duplicate applications", () => {
    const s = as(initialState(), "candidate-anna");
    const input = {
      type: "submit" as const,
      jobId: s.jobs[0].id,
      notes: "",
      generated: "",
      answer: "Approved application with sufficient context.",
      consent: false,
    };
    expect(() => transition(s, input, time)).toThrow("Zatwierdź");
    expect(() => transition(submitted(), { ...input, consent: true }, time)).toThrow("już wysłana");
    expect(s.applications).toHaveLength(1);
  });
  it("preserves approved sources while profile and notes evolve", () => {
    const s = submitted();
    const app = s.applications.at(-1)!;
    const changed = transition(s, {
      type: "profile",
      value: {
        name: "Updated Name",
        headline: "Updated Headline",
        bio: "Changed",
        location: "Wrocław",
      },
    });
    expect(changed.applications.at(-1)).toEqual(app);
    expect(app.candidateName).toBe("Anna Kowalska");
    expect(app.sourceNotes).toBe("Original notes");
    expect(app.generatedAnswer).toBe("Generated copy");
  });
  it("supports employer review through conversation and continuation without skipping stages", () => {
    let s = as(submitted(), "employer-brightlabs");
    expect(() =>
      transition(
        s,
        { type: "stage", applicationId: "application-anna", stage: "continued", note: "" },
        time,
      ),
    ).toThrow();
    for (const stage of [
      "reviewed",
      "interview_invited",
      "first_conversation_held",
      "continued",
      "hired",
    ] as const)
      s = transition(
        s,
        { type: "stage", applicationId: "application-anna", stage, note: "Employer note" },
        time,
      );
    expect(s.applications.at(-1)?.stage).toBe("hired");
    expect(s.applications.at(-1)?.events).toHaveLength(6);
  });
  it("rejects another employer’s stage writes and another candidate’s withdrawal", () => {
    expect(() =>
      transition(
        as(submitted(), "employer-northstar"),
        { type: "stage", applicationId: "application-anna", stage: "reviewed", note: "" },
        time,
      ),
    ).toThrow();
    expect(() =>
      transition(
        as(submitted(), "candidate-marek"),
        { type: "withdraw", applicationId: "application-anna" },
        time,
      ),
    ).toThrow();
  });
  it("makes withdrawal terminal and keeps drafts and saved jobs person-specific", () => {
    let s = submitted();
    s = transition(s, { type: "withdraw", applicationId: "application-anna" }, time);
    expect(() =>
      transition(
        as(s, "employer-brightlabs"),
        { type: "stage", applicationId: "application-anna", stage: "reviewed", note: "" },
        time,
      ),
    ).toThrow();
    s = transition(s, {
      type: "draft",
      jobId: s.jobs[1].id,
      notes: "Notes",
      generated: "Output",
      answer: "Edited",
    });
    s = transition(s, { type: "toggle_saved", jobId: s.jobs[1].id });
    expect(s.drafts[0].candidateId).toBe("candidate-anna");
    expect(s.saved[0].candidateId).toBe("candidate-anna");
  });
  it("validates broken references, duplicate submissions and invalid histories on import", () => {
    const s = submitted();
    s.applications.push({ ...s.applications.at(-1)!, id: "another-id" });
    expect(stateSchema.safeParse(s).success).toBe(false);
    const broken = submitted();
    broken.applications.at(-1)!.events.push({ stage: "hired", at: time, note: "" });
    broken.applications.at(-1)!.stage = "hired";
    expect(stateSchema.safeParse(broken).success).toBe(false);
    const unknown = initialState();
    unknown.jobs[0].companyId = "missing";
    expect(stateSchema.safeParse(unknown).success).toBe(false);
  });
  it("only publishes own-company jobs and keeps submitted job snapshots unchanged", () => {
    const state = as(submitted(), "employer-brightlabs");
    const updated = { ...state.jobs[0], title: "Updated public role" };
    const result = transition(state, { type: "publish", job: updated });
    expect(result.jobs[0].title).toBe("Updated public role");
    expect(result.applications.at(-1)?.jobTitle).toBe("AI Product Manager");
    expect(() =>
      transition(as(state, "employer-northstar"), { type: "publish", job: updated }),
    ).toThrow();
    expect(() =>
      transition(state, { type: "publish", job: { ...updated, salaryMin: 500, salaryMax: 1 } }),
    ).toThrow();
  });
});

describe("project follow-up questions", () => {
  const later = "2026-11-03T12:00:00.000Z";
  const afterDeadline = "2026-11-05T10:00:01.000Z";
  const id = "application-anna";
  const answers = [
    "Sama wybrałam zakres.",
    "Pierwszy model mylił kategorie.",
    "Porównałam czas obsługi.",
  ];
  function asked() {
    return transition(
      as(submitted(), "employer-brightlabs"),
      { type: "inquiry_send", applicationId: id },
      time,
    );
  }
  it("sends the fixed questions once, with a 48 hour deadline and no stage change", () => {
    const s = asked();
    const app = s.applications.at(-1)!;
    expect(app.inquiry).toMatchObject({
      questions: [...PROJECT_QUESTIONS],
      status: "pending",
      dueAt: "2026-11-05T10:00:00.000Z",
    });
    expect(app.stage).toBe("submitted");
    expect(app.events).toHaveLength(1);
    expect(() => transition(s, { type: "inquiry_send", applicationId: id }, time)).toThrow(
      "już wysłane",
    );
    expect(() =>
      transition(
        as(submitted(), "employer-northstar"),
        { type: "inquiry_send", applicationId: id },
        time,
      ),
    ).toThrow();
    expect(() =>
      transition(
        as(submitted(), "candidate-anna"),
        { type: "inquiry_send", applicationId: id },
        time,
      ),
    ).toThrow();
  });
  it("is only offered before the interview stage", () => {
    let s = as(submitted(), "employer-brightlabs");
    for (const stage of ["reviewed", "interview_invited"] as const)
      s = transition(s, { type: "stage", applicationId: id, stage, note: "" }, time);
    expect(() => transition(s, { type: "inquiry_send", applicationId: id }, time)).toThrow(
      "Na tym etapie",
    );
  });
  it("lets only the candidate answer every question before the deadline", () => {
    const s = as(asked(), "candidate-anna");
    expect(() =>
      transition(s, { type: "inquiry_answer", applicationId: id, answers: ["a", " ", "c"] }, later),
    ).toThrow("wszystkie");
    expect(() =>
      transition(s, { type: "inquiry_answer", applicationId: id, answers }, afterDeadline),
    ).toThrow("Termin");
    expect(() =>
      transition(
        as(asked(), "candidate-marek"),
        { type: "inquiry_answer", applicationId: id, answers },
        later,
      ),
    ).toThrow();
    const answered = transition(s, { type: "inquiry_answer", applicationId: id, answers }, later);
    expect(answered.applications.at(-1)!.inquiry).toMatchObject({
      status: "answered",
      answers,
      respondedAt: later,
    });
    expect(() =>
      transition(answered, { type: "inquiry_decline", applicationId: id }, later),
    ).toThrow("nie czekają");
  });
  it("records a decline as a decline and expiry only as a derived view", () => {
    const pending = asked().applications.at(-1)!.inquiry;
    expect(inquiryView(pending, later)).toBe("pending");
    expect(inquiryView(pending, afterDeadline)).toBe("expired");
    const declined = transition(
      as(asked(), "candidate-anna"),
      { type: "inquiry_decline", applicationId: id },
      later,
    );
    expect(declined.applications.at(-1)!.inquiry).toMatchObject({
      status: "declined",
      answers: [],
    });
    expect(inquiryView(declined.applications.at(-1)!.inquiry, later)).toBe("declined");
  });
  it("invites through the existing stage history with the reason as the employer note", () => {
    let s = transition(
      as(asked(), "candidate-anna"),
      { type: "inquiry_answer", applicationId: id, answers },
      later,
    );
    s = as(s, "employer-brightlabs");
    expect(() =>
      transition(
        s,
        { type: "inquiry_decision", applicationId: id, kind: "invite", reason: "  " },
        later,
      ),
    ).toThrow("dlaczego");
    s = transition(
      s,
      { type: "inquiry_decision", applicationId: id, kind: "invite", reason: "Konkretne decyzje." },
      later,
    );
    const app = s.applications.at(-1)!;
    expect(app.stage).toBe("interview_invited");
    expect(app.events.map((e) => e.stage)).toEqual(["submitted", "reviewed", "interview_invited"]);
    expect(app.events.at(-1)!.note).toBe("Konkretne decyzje.");
    expect(app.inquiry?.decision).toEqual({
      kind: "invite",
      reason: "Konkretne decyzje.",
      at: later,
    });
    expect(() =>
      transition(
        s,
        { type: "inquiry_decision", applicationId: id, kind: "defer", reason: "Jeszcze raz." },
        later,
      ),
    ).toThrow();
  });
  it("defers without changing the stage and requires a response or expiry first", () => {
    const s = as(asked(), "employer-brightlabs");
    const decision = {
      type: "inquiry_decision" as const,
      applicationId: id,
      kind: "defer" as const,
      reason: "Ogólne odpowiedzi.",
    };
    expect(() => transition(s, decision, later)).toThrow("nie jest teraz dostępna");
    const deferred = transition(s, decision, afterDeadline);
    const app = deferred.applications.at(-1)!;
    expect(app.stage).toBe("submitted");
    expect(app.events).toHaveLength(1);
    expect(inquiryView(app.inquiry, afterDeadline)).toBe("decided");
  });
  it("keeps saves without an inquiry valid and rejects inconsistent inquiries on import", () => {
    expect(stateSchema.safeParse(initialState()).success).toBe(true);
    const broken = asked();
    broken.applications.at(-1)!.inquiry!.status = "answered";
    expect(stateSchema.safeParse(broken).success).toBe(false);
  });
});
