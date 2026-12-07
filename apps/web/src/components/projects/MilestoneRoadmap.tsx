"use client";

import { Check, ChevronRight, Flag } from "lucide-react";
import { TonePill } from "@/components/records/RecordChrome";
import { milestoneRoadmap, roadmapJoin, type RoadmapStop } from "@/lib/milestone-roadmap";
import { formatDisplayDate } from "@/lib/seed";
import type { Milestone, Task } from "@/lib/types";

export function MilestoneRoadmap({
  phases,
  milestones,
  tasks,
  today,
  selectedId,
  onSelect,
  onViewAll,
}: {
  phases: Milestone[];
  milestones: Milestone[];
  tasks: Task[];
  today: string;
  selectedId?: string | null;
  onSelect: (id: string) => void;
  onViewAll: () => void;
}) {
  const stops = milestoneRoadmap(phases, milestones, tasks, today);

  return (
    <section className="roadmap" aria-label="Milestone roadmap">
      <div className="roadmap-head">
        <h2>
          <Flag size={16} />
          Milestone Roadmap
        </h2>
        <button type="button" className="roadmap-all" onClick={onViewAll}>
          View all milestones
          <ChevronRight size={14} />
        </button>
      </div>
      {stops.length ? (
        <ol className="roadmap-track">
          {stops.map((stop, index) => (
            <RoadmapStopView
              key={stop.id}
              stop={stop}
              join={index > 0 ? roadmapJoin(stops[index - 1].tone, stop.tone) : null}
              selected={selectedId === stop.id}
              onSelect={onSelect}
            />
          ))}
        </ol>
      ) : (
        <p className="roadmap-empty">No milestones on this project yet.</p>
      )}
    </section>
  );
}

function RoadmapStopView({
  stop,
  join,
  selected,
  onSelect,
}: {
  stop: RoadmapStop;
  join: "done" | "risk" | "muted" | null;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const showStatus = stop.tone === "progress" || stop.tone === "risk";
  return (
    <li className={`roadmap-stop is-${stop.tone}${selected ? " is-selected" : ""}`}>
      {join ? <span className={`roadmap-join is-${join}`} aria-hidden="true" /> : null}
      <button
        type="button"
        aria-pressed={selected}
        aria-label={`${stop.name}, due ${formatDisplayDate(stop.due)}, ${stop.status}, ${stop.progress} percent`}
        onClick={() => onSelect(stop.id)}
      >
        <span className="roadmap-node" aria-hidden="true">
          {stop.tone === "done" ? <Check size={12} strokeWidth={3} /> : null}
        </span>
        <span className="roadmap-name">{stop.name}</span>
        <span className="roadmap-date">{formatDisplayDate(stop.due)}</span>
        <span className="roadmap-meta">
          {showStatus ? <TonePill value={stop.status} /> : <span className="roadmap-quiet">{stop.status}</span>}
          <span className="roadmap-progress">{stop.progress}%</span>
        </span>
      </button>
    </li>
  );
}
