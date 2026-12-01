"use client";

import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { clsx } from "clsx";

const PILLARS = [
  {
    id: "company",
    title: "Company visibility",
    body: "The client sits on every job.",
    detail: "Open one company and see projects, invoices, contacts, and activity on the same record.",
    image: "/tours/companies.jpg?v=9",
    watch: "watch-companies",
  },
  {
    id: "projects",
    title: "Project management",
    body: "The live book, not a status slide.",
    detail: "Open jobs by company, owner, status, budget, and due date. Filters cover what is open, recent, yours, or overdue.",
    image: "/marketing/shot-projects.jpg?v=9",
    watch: "watch-projects",
  },
  {
    id: "plan",
    title: "Project planning",
    body: "Milestones the team can run.",
    detail: "Phases, milestones, and tasks sit on the schedule the team runs, with dates and budget on each row.",
    image: "/marketing/shot-plan.jpg?v=9",
    watch: "watch-schedule",
  },
  {
    id: "ideas",
    title: "Ideas and initiatives",
    body: "Intake before it is a project.",
    detail: "Score an idea, keep the objective attached, then convert it when the book has room.",
    image: "/marketing/shot-ideas.jpg?v=9",
    watch: "watch-ideas",
  },
  {
    id: "team",
    title: "Team visibility",
    body: "Who is loaded, and by how much.",
    detail: "Load, assignments, and open work stay on the people already in flight.",
    image: "/marketing/shot-resources.jpg?v=9",
    watch: "watch-resources",
  },
  {
    id: "insights",
    title: "Project insights",
    body: "Budget and hours on the job.",
    detail: "Budget and hours on the project, with spend and time across the months.",
    image: "/marketing/shot-insights.jpg?v=9",
    watch: "watch-schedule",
  },
  {
    id: "service",
    title: "Service operations",
    body: "Field work in the same workspace.",
    detail: "Work Journey, schedule, approvals, and the employee clock live next to the project book.",
    image: "/marketing/shot-service.jpg?v=9",
    watch: "watch-service",
  },
] as const;

export function LandingConnected() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const pillar = PILLARS[active] ?? PILLARS[0];

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % PILLARS.length);
    }, 5600);
    return () => window.clearInterval(timer);
  }, [paused]);

  function select(index: number) {
    setPaused(true);
    setActive(index);
  }

  return (
    <section
      className="mkt-band mkt-band-pmo"
      id="connected"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="mkt-band-inner mkt-band-inner-wide">
        <div className="mkt-pmo-head">
          <p className="mkt-kicker">Built around the way PMOs work</p>
          <h2>Companies, the schedule, and the work in flight.</h2>
        </div>
        <div className="mkt-pmo-console">
          <ol className="mkt-pmo-rail" role="tablist" aria-label="How the workspace stays connected">
            {PILLARS.map((item, index) => {
              const selected = index === active;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    className={clsx("mkt-pmo-beat", selected && "is-active")}
                    onClick={() => select(index)}
                    onFocus={() => select(index)}
                  >
                    <span className="mkt-pmo-index">{String(index + 1).padStart(2, "0")}</span>
                    <span>
                      <strong>{item.title}</strong>
                      <em>{item.body}</em>
                    </span>
                    {selected && !paused ? <i className="mkt-pmo-progress" aria-hidden /> : null}
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="mkt-pmo-stage" aria-live="polite">
            <div className="mkt-shot">
              <img src={pillar.image} alt="" />
            </div>
            <div className="mkt-pmo-stage-copy">
              <p className="mkt-kicker">{pillar.title}</p>
              <p>{pillar.detail}</p>
              <a className="mkt-pmo-watch" href={`#${pillar.watch}`}>
                Watch this in the live workspace
                <ArrowRight size={16} />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
