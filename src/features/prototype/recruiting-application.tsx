import { useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ApplicationRecord } from "./application-record";
import { nextStages, stageLabels, type Application } from "./model";
import {
  EmployerQuestionsPanel,
  QUESTIONS_TAB,
  canAskAboutProject,
  employerAwaitsDecision,
  inquiryHistory,
  questionsTabLabel,
} from "./project-inquiry";
import { usePrototype } from "./store";

export function RecruitingApplication({ application }: { application: Application }) {
  const { state, run } = usePrototype();
  const [note, setNote] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const statusRef = useRef<HTMLSpanElement>(null);
  const pendingFocus = useRef(false);
  const questionsHeading = useRef<HTMLHeadingElement>(null);
  const focusQuestions = useRef(false);
  const [reason, setReason] = useState("");
  const [tab, setTab] = useState(() =>
    employerAwaitsDecision(application) ? QUESTIONS_TAB : "answer",
  );
  const company = state.companies.find((item) => item.id === application.companyId);
  const companyName = company?.name ?? "";
  const availableStages = nextStages[application.stage];
  const activeTab = tab;

  useLayoutEffect(() => {
    if (focusQuestions.current && activeTab === QUESTIONS_TAB) {
      questionsHeading.current?.focus();
      focusQuestions.current = false;
    }
  }, [activeTab]);

  useLayoutEffect(() => {
    if (pendingFocus.current) {
      statusRef.current?.focus();
      pendingFocus.current = false;
    }
  }, [application.stage]);

  return (
    <>
      <ApplicationRecord
        application={application}
        companyName={companyName}
        audience="employer"
        history={application.events}
        extraHistory={inquiryHistory(application, "employer")}
        statusRef={statusRef}
        tab={activeTab}
        onTabChange={setTab}
        answerFooter={
          canAskAboutProject(application) ? (
            <div className="record-actions">
              <Button
                variant="outline"
                onClick={() => {
                  focusQuestions.current = true;
                  setTab(QUESTIONS_TAB);
                }}
              >
                Dopytaj o projekt
              </Button>
            </div>
          ) : undefined
        }
        extraSections={[
          {
            value: QUESTIONS_TAB,
            label: questionsTabLabel(application, "employer"),
            content: (
              <EmployerQuestionsPanel
                application={application}
                companyName={companyName}
                reason={reason}
                onReasonChange={setReason}
                headingRef={questionsHeading}
                onStageChanged={(message) => {
                  setAnnouncement(message);
                  pendingFocus.current = true;
                }}
              />
            ),
          },
        ]}
        footer={
          availableStages.length > 0 ? (
            <>
              <p className="record-caption">Notatka zapisze się w historii po zmianie etapu.</p>
              <div className="record-actions">
                {availableStages.map((stage) => (
                  <Button
                    key={stage}
                    variant={stage === "rejected" ? "outline" : "default"}
                    onClick={() => {
                      if (run({ type: "stage", applicationId: application.id, stage, note })) {
                        setNote("");
                        setAnnouncement(`Zapisano etap: ${stageLabels[stage]}.`);
                        pendingFocus.current = true;
                      }
                    }}
                  >
                    {stageLabels[stage]}
                  </Button>
                ))}
              </div>
            </>
          ) : (
            <p className="record-caption">
              {stageLabels[application.stage]}. Brak kolejnych działań w tym procesie.
            </p>
          )
        }
      >
        {availableStages.length > 0 ? (
          <>
            <h3>
              <label htmlFor="recruiting-note">Notatka rekrutacyjna</label>
            </h3>
            <p className="record-caption" id="recruiting-note-hint">
              Widoczna tylko pracodawcy w tym scenariuszu.
            </p>
            <Textarea
              id="recruiting-note"
              aria-label="Notatka rekrutacyjna (widoczna pracodawcy)"
              aria-describedby="recruiting-note-hint"
              maxLength={12000}
              rows={4}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Co warto sprawdzić w rozmowie?"
            />
          </>
        ) : null}
      </ApplicationRecord>
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </>
  );
}
