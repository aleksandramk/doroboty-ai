import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { RecordNote } from "./application-record";
import {
  INQUIRY_HOURS,
  INQUIRY_STAGES,
  PROJECT_QUESTIONS,
  inquiryView,
  type Application,
} from "./model";
import { usePrototype } from "./store";

/** Follow-up project questions ("Dopytaj o projekt"); see docs/tasks/dopytaj-o-projekt.md. */
export const QUESTIONS_TAB = "questions";
const TERMINAL = ["hired", "rejected", "withdrawn"];
const dateFormat = new Intl.DateTimeFormat("pl-PL", { dateStyle: "medium", timeStyle: "short" });
const formatDate = (value: string) => dateFormat.format(new Date(value));
const nowIso = () => new Date().toISOString();

function inquiryMessage(companyName: string, jobTitle: string) {
  return `Rekruter z firmy ${companyName} jest zainteresowany Twoją aplikacją na stanowisko ${jobTitle}. Zanim umówi rozmowę, chce lepiej poznać projekt, który opisałeś(-aś). Odpowiedz w ciągu ${INQUIRY_HOURS} godzin na ${PROJECT_QUESTIONS.length} pytania:`;
}

export function canAskAboutProject(application: Application) {
  return !application.inquiry && INQUIRY_STAGES.includes(application.stage);
}

/** True when the employer still has to decide after a response, decline or expiry. */
export function employerAwaitsDecision(application: Application, now = nowIso()) {
  return (
    ["answered", "declined", "expired"].includes(inquiryView(application.inquiry, now)) &&
    INQUIRY_STAGES.includes(application.stage)
  );
}

export function candidateAwaitsAnswer(application: Application, now = nowIso()) {
  return (
    inquiryView(application.inquiry, now) === "pending" && !TERMINAL.includes(application.stage)
  );
}

/** Pink count marker for candidate navigation and cards; paired with text for assistive tech. */
export function ActionMarker({ count, label }: { count?: number; label: string }) {
  return (
    <>
      <span className="action-marker" aria-hidden="true">
        {count}
      </span>
      <span className="sr-only">{label}</span>
    </>
  );
}

/** Short list tag; null when nothing about the questions needs attention. */
export function inquiryTag(
  application: Application,
  audience: "candidate" | "employer",
  now = nowIso(),
) {
  if (audience === "candidate")
    return candidateAwaitsAnswer(application, now) ? "Czeka na Twoją odpowiedź" : null;
  const view = inquiryView(application.inquiry, now);
  if (view === "decided")
    return application.inquiry?.decision?.kind === "defer" &&
      INQUIRY_STAGES.includes(application.stage)
      ? "Odłożono po dopytaniu"
      : null;
  if (TERMINAL.includes(application.stage)) return null;
  return (
    {
      none: null,
      pending: "Pytania wysłane",
      expired: "Brak odpowiedzi w terminie",
      answered: "Nowe odpowiedzi na pytania",
      declined: "Odmowa odpowiedzi na pytania",
    }[view] ?? null
  );
}

/** Timeline entries; the deferral reason is employer-only. Invitations already appear as a stage. */
export function inquiryHistory(
  application: Application,
  audience: "candidate" | "employer",
): RecordNote[] {
  const inquiry = application.inquiry;
  if (!inquiry) return [];
  const employer = audience === "employer";
  const items: RecordNote[] = [
    {
      id: "inquiry-asked",
      title: employer ? "Wysłano pytania o projekt" : "Pytania od pracodawcy",
      at: inquiry.askedAt,
    },
  ];
  if (inquiry.respondedAt)
    items.push({
      id: "inquiry-response",
      title:
        inquiry.status === "answered"
          ? employer
            ? "Kandydat odpowiedział na pytania"
            : "Wysłano odpowiedzi na pytania"
          : employer
            ? "Kandydat odmówił odpowiedzi"
            : "Odmówiono odpowiedzi na pytania",
      at: inquiry.respondedAt,
    });
  if (employer && inquiry.decision?.kind === "defer")
    items.push({
      id: "inquiry-decision",
      title: "Odłożono po dopytaniu",
      at: inquiry.decision.at,
      note: inquiry.decision.reason,
    });
  return items;
}

export function questionsTabLabel(application: Application, audience: "candidate" | "employer") {
  if (audience === "candidate")
    return candidateAwaitsAnswer(application) ? "Pytania (nowe)" : "Pytania";
  return employerAwaitsDecision(application) ? "Pytania (nowe)" : "Pytania";
}

function QuestionList({ questions, answers }: { questions: string[]; answers?: string[] }) {
  return (
    <ol className="inquiry-list">
      {questions.map((question, index) => (
        <li key={question}>
          <strong>{question}</strong>
          {answers && <p>{answers[index]}</p>}
        </li>
      ))}
    </ol>
  );
}

export function EmployerQuestionsPanel({
  application,
  companyName,
  reason,
  onReasonChange,
  onStageChanged,
  headingRef,
}: {
  application: Application;
  companyName: string;
  reason: string;
  onReasonChange: (value: string) => void;
  onStageChanged: (message: string) => void;
  headingRef: RefObject<HTMLHeadingElement | null>;
}) {
  const { run } = usePrototype();
  const [reasonInvalid, setReasonInvalid] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const reasonRef = useRef<HTMLTextAreaElement>(null);
  const focusHeading = useRef(false);
  const inquiry = application.inquiry;
  const view = inquiryView(inquiry);

  useLayoutEffect(() => {
    if (focusHeading.current) headingRef.current?.focus();
    focusHeading.current = false;
  }, [view, headingRef]);

  const heading = (
    <h3 id="inquiry-heading" ref={headingRef} tabIndex={-1} className="inquiry-heading">
      {inquiry ? "Pytania o projekt" : "Dopytaj o projekt"}
    </h3>
  );
  const status = (
    <p role="status" className="sr-only">
      {announcement}
    </p>
  );

  if (!inquiry) {
    if (!INQUIRY_STAGES.includes(application.stage))
      return (
        <>
          {heading}
          <p className="inquiry-state">
            {TERMINAL.includes(application.stage)
              ? "Proces tej aplikacji jest zakończony. Pytań o projekt nie można już wysłać."
              : "Pytania o projekt można wysłać tylko przed zaproszeniem na rozmowę."}
          </p>
          <p className="record-caption">
            Na tym etapie nie wysłano pytań, więc w historii procesu nie ma wpisów o pytaniach.
          </p>
        </>
      );
    return (
      <>
        {heading}
        <p>
          Kandydat dostanie {PROJECT_QUESTIONS.length} pytania o projekt z aplikacji i{" "}
          {INQUIRY_HOURS} godziny na odpowiedź. Etap procesu się nie zmieni.
        </p>
        <div className="inquiry-preview" aria-label="Podgląd wiadomości do kandydata" role="group">
          <p className="inquiry-audience">Zobaczy to kandydat</p>
          <p>{inquiryMessage(companyName, application.jobTitle)}</p>
          <QuestionList questions={[...PROJECT_QUESTIONS]} />
        </div>
        <div className="record-actions">
          <Button
            onClick={() => {
              if (run({ type: "inquiry_send", applicationId: application.id })) {
                focusHeading.current = true;
                setAnnouncement("Wysłano pytania o projekt.");
              }
            }}
          >
            Wyślij pytania
          </Button>
        </div>
        {status}
      </>
    );
  }

  const decide = (kind: "invite" | "defer") => {
    if (!reason.trim()) {
      setReasonInvalid(true);
      reasonRef.current?.focus();
      return;
    }
    if (run({ type: "inquiry_decision", applicationId: application.id, kind, reason })) {
      setReasonInvalid(false);
      onReasonChange("");
      if (kind === "invite") onStageChanged("Zaproszono na rozmowę.");
      else {
        focusHeading.current = true;
        setAnnouncement("Odłożono kandydata. Powód zapisano w historii.");
      }
    }
  };

  return (
    <>
      {heading}
      <p className="record-caption">
        Wysłano: <time dateTime={inquiry.askedAt}>{formatDate(inquiry.askedAt)}</time>. Termin
        odpowiedzi: <time dateTime={inquiry.dueAt}>{formatDate(inquiry.dueAt)}</time>.
      </p>
      {view === "pending" && (
        <>
          <p className="inquiry-state">
            {TERMINAL.includes(application.stage)
              ? "Proces zakończył się przed odpowiedzią kandydata."
              : "Czekamy na odpowiedź kandydata."}
          </p>
          <QuestionList questions={inquiry.questions} />
        </>
      )}
      {(view === "expired" || (view === "decided" && inquiry.status === "pending")) && (
        <>
          <p className="inquiry-state">Kandydat nie odpowiedział w terminie.</p>
          <QuestionList questions={inquiry.questions} />
        </>
      )}
      {inquiry.status === "declined" && (
        <>
          <p className="inquiry-state">
            Kandydat odmówił odpowiedzi na pytania
            {inquiry.respondedAt && (
              <>
                {" "}
                (<time dateTime={inquiry.respondedAt}>{formatDate(inquiry.respondedAt)}</time>)
              </>
            )}
            .
          </p>
          <QuestionList questions={inquiry.questions} />
        </>
      )}
      {inquiry.status === "answered" && (
        <>
          <p className="inquiry-state">
            Odpowiedzi kandydata
            {inquiry.respondedAt && (
              <>
                {" "}
                z <time dateTime={inquiry.respondedAt}>{formatDate(inquiry.respondedAt)}</time>
              </>
            )}
            :
          </p>
          <QuestionList questions={inquiry.questions} answers={inquiry.answers} />
          <div className="inquiry-hint">
            <strong>Wskazówka:</strong> konkretna odpowiedź opisuje własną decyzję kandydata,
            konkretny błąd i sposób sprawdzenia wyniku. Ogólnik to lista narzędzi albo opis bez
            tego, co kandydat zrobił sam.
          </div>
        </>
      )}
      {inquiry.decision ? (
        <p className="inquiry-decision">
          <strong>
            {inquiry.decision.kind === "invite" ? "Zaproszono na rozmowę" : "Odłożono"}
          </strong>{" "}
          (<time dateTime={inquiry.decision.at}>{formatDate(inquiry.decision.at)}</time>):{" "}
          {inquiry.decision.reason}
        </p>
      ) : employerAwaitsDecision(application) ? (
        <div className="inquiry-decide">
          <h4>
            <label htmlFor="inquiry-reason">Twoja decyzja: dlaczego?</label>
          </h4>
          <p className="record-caption" id="inquiry-reason-hint">
            Jedno zdanie, widoczne tylko pracodawcy. Zapisze się w historii procesu.
          </p>
          <Textarea
            id="inquiry-reason"
            ref={reasonRef}
            rows={2}
            maxLength={500}
            value={reason}
            aria-invalid={reasonInvalid || undefined}
            aria-describedby={
              reasonInvalid ? "inquiry-reason-hint inquiry-reason-error" : "inquiry-reason-hint"
            }
            onChange={(event) => {
              onReasonChange(event.target.value);
              if (event.target.value.trim()) setReasonInvalid(false);
            }}
            placeholder="Np. konkretnie opisuje własne decyzje i sposób pomiaru."
          />
          {reasonInvalid && (
            <p id="inquiry-reason-error" className="error-message" role="alert">
              Napisz jednym zdaniem, dlaczego podejmujesz tę decyzję.
            </p>
          )}
          <div className="record-actions">
            <Button onClick={() => decide("invite")}>Zaproś na rozmowę</Button>
            <Button variant="outline" onClick={() => decide("defer")}>
              Odłóż
            </Button>
          </div>
        </div>
      ) : null}
      {status}
    </>
  );
}

export function CandidateQuestionsPanel({
  application,
  companyName,
  answers,
  onAnswersChange,
}: {
  application: Application;
  companyName: string;
  answers: string[];
  onAnswersChange: (value: string[]) => void;
}) {
  const { run } = usePrototype();
  const [invalid, setInvalid] = useState<boolean[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const fields = useRef<(HTMLTextAreaElement | null)[]>([]);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const declineRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const focusAfter = useRef<"heading" | "decline" | "confirm" | null>(null);
  const inquiry = application.inquiry;
  const view = inquiryView(inquiry);

  useLayoutEffect(() => {
    const targets = { heading: headingRef, decline: declineRef, confirm: confirmRef };
    if (focusAfter.current) targets[focusAfter.current].current?.focus();
    focusAfter.current = null;
  }, [confirming, view]);

  if (!inquiry) return null;
  const heading = (
    <h3 ref={headingRef} tabIndex={-1} className="inquiry-heading">
      Pytania o Twój projekt
    </h3>
  );
  const status = (
    <p role="status" className="sr-only">
      {announcement}
    </p>
  );
  const message = <p>{inquiryMessage(companyName, application.jobTitle)}</p>;

  if (inquiry.status === "answered")
    return (
      <>
        {heading}
        {message}
        <p className="inquiry-state">
          Wysłano odpowiedzi:{" "}
          <time dateTime={inquiry.respondedAt}>{formatDate(inquiry.respondedAt!)}</time>.
        </p>
        <QuestionList questions={inquiry.questions} answers={inquiry.answers} />
        {status}
      </>
    );
  if (inquiry.status === "declined")
    return (
      <>
        {heading}
        {message}
        <p className="inquiry-state">
          Odmówiono odpowiedzi:{" "}
          <time dateTime={inquiry.respondedAt}>{formatDate(inquiry.respondedAt!)}</time>.
        </p>
        <QuestionList questions={inquiry.questions} />
        {status}
      </>
    );
  if (!candidateAwaitsAnswer(application))
    return (
      <>
        {heading}
        {message}
        <p className="inquiry-state">
          {view === "expired"
            ? "Termin na odpowiedź minął."
            : "Proces tej aplikacji jest zakończony. Pytania nie wymagają już odpowiedzi."}
        </p>
        <QuestionList questions={inquiry.questions} />
      </>
    );

  const submit = () => {
    const missing = inquiry.questions.map((_, index) => !answers[index]?.trim());
    setInvalid(missing);
    const first = missing.indexOf(true);
    if (first >= 0) {
      fields.current[first]?.focus();
      return;
    }
    if (run({ type: "inquiry_answer", applicationId: application.id, answers })) {
      focusAfter.current = "heading";
      setAnnouncement("Wysłano odpowiedzi na pytania.");
      onAnswersChange([]);
    }
  };

  return (
    <>
      {heading}
      {message}
      <p className="inquiry-deadline">
        Odpowiedz do: <time dateTime={inquiry.dueAt}>{formatDate(inquiry.dueAt)}</time>
      </p>
      <form
        noValidate
        className="inquiry-form"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        {inquiry.questions.map((question, index) => (
          <div className="inquiry-field" key={question}>
            <label htmlFor={`inquiry-answer-${index}`}>
              {index + 1}. {question}
            </label>
            <Textarea
              id={`inquiry-answer-${index}`}
              ref={(element) => {
                fields.current[index] = element;
              }}
              rows={3}
              maxLength={4000}
              value={answers[index] ?? ""}
              aria-invalid={invalid[index] || undefined}
              aria-describedby={invalid[index] ? `inquiry-answer-error-${index}` : undefined}
              onChange={(event) => {
                const next = inquiry.questions.map((_, i) => answers[i] ?? "");
                next[index] = event.target.value;
                onAnswersChange(next);
                if (event.target.value.trim())
                  setInvalid((list) => list.map((value, i) => (i === index ? false : value)));
              }}
            />
            {invalid[index] && (
              <p id={`inquiry-answer-error-${index}`} className="error-message" role="alert">
                Odpowiedz na to pytanie.
              </p>
            )}
          </div>
        ))}
        <p className="record-caption">
          Odpowiedzi zobaczy pracodawca. Twoja wysłana aplikacja się nie zmieni.
        </p>
        {confirming ? (
          <div className="record-withdrawal">
            <p>Czy na pewno chcesz odmówić odpowiedzi? Tego nie można cofnąć.</p>
            <div className="record-actions">
              <Button
                type="button"
                ref={confirmRef}
                variant="destructive"
                onClick={() => {
                  if (run({ type: "inquiry_decline", applicationId: application.id })) {
                    focusAfter.current = "heading";
                    setConfirming(false);
                    setAnnouncement("Odmówiono odpowiedzi na pytania.");
                  }
                }}
              >
                Potwierdź odmowę
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  focusAfter.current = "decline";
                  setConfirming(false);
                }}
              >
                Anuluj
              </Button>
            </div>
          </div>
        ) : (
          <div className="record-actions">
            <Button type="submit">Wyślij odpowiedzi</Button>
            <Button
              type="button"
              ref={declineRef}
              variant="outline"
              onClick={() => {
                focusAfter.current = "confirm";
                setConfirming(true);
              }}
            >
              Odmów odpowiedzi
            </Button>
          </div>
        )}
      </form>
      {status}
    </>
  );
}
