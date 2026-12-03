"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  ClipboardCheck,
  Menu,
  Play,
  Target,
  Users,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import { LandingConnected } from "@/components/marketing/LandingConnected";
import { LandingDemo } from "@/components/marketing/LandingDemo";
import { LandingFaq } from "@/components/marketing/LandingFaq";
import { LandingPacks } from "@/components/marketing/LandingPacks";
import { LandingTour } from "@/components/marketing/LandingTour";
import { useAuth } from "@/lib/auth";

const TOURS = [
  {
    id: "companies",
    label: "Companies",
    title: "Companies and contacts",
    caption: "Clients, people, and open work on one roster.",
    src: "/tours/companies.mp4?v=9",
    poster: "/tours/companies.jpg?v=9",
  },
  {
    id: "projects",
    label: "Projects",
    title: "The live book of jobs",
    caption: "Status, owner, budget, and due date on every project.",
    src: "/tours/projects.mp4?v=9",
    poster: "/tours/projects.jpg?v=9",
  },
  {
    id: "schedule",
    label: "Schedule",
    title: "The plan the team runs",
    caption: "Phases, milestones, and tasks with dates and budget.",
    src: "/tours/plan.mp4?v=9",
    poster: "/tours/plan.jpg?v=9",
  },
  {
    id: "ideas",
    label: "Ideas",
    title: "Intake before a project",
    caption: "Score an idea, then convert it when it should become a job.",
    src: "/tours/ideas.mp4?v=9",
    poster: "/tours/ideas.jpg?v=9",
  },
  {
    id: "billing",
    label: "Billing",
    title: "Invoices on the job",
    caption: "Quotes, retainers, expenses, and invoices stay with the work.",
    src: "/tours/billing.mp4?v=9",
    poster: "/tours/billing.jpg?v=9",
  },
  {
    id: "resources",
    label: "Resources",
    title: "Time and capacity",
    caption: "Timesheets and load before the next assignment.",
    src: "/tours/resources.mp4?v=9",
    poster: "/tours/resources.jpg?v=9",
  },
  {
    id: "service",
    label: "Service",
    title: "Field work",
    caption: "Work orders, schedule, and approvals beside the project book.",
    src: "/tours/service.mp4?v=9",
    poster: "/tours/service.jpg?v=9",
  },
] as const;

const FEATURES = [
  { title: "Companies and contacts", icon: Building2, body: "The client, the people, and the activity stay on one company." },
  { title: "Projects, work, and tickets", icon: Briefcase, body: "The job, the tasks, and the tickets sit on the same record." },
  { title: "Schedule", icon: Calendar, body: "Phases, milestones, and tasks on the plan the team runs." },
  { title: "Timesheets and resources", icon: Users, body: "Log time, then see who is loaded before the next assignment." },
  { title: "Billing and retainers", icon: Wallet, body: "Quotes, invoices, expenses, and retainers stay with the job." },
  { title: "Ideas", icon: Target, body: "Score intake, keep the objective, and convert it into a project." },
  { title: "Service operations", icon: ClipboardCheck, body: "Work orders, recurring visits, schedule, approvals, and the employee portal." },
  { title: "Reports and analytics", icon: BarChart3, body: "Read budget, hours, and delivery from the work already in the book." },
];

const ACTION_SHOTS = [
  {
    src: "/marketing/shot-overview.jpg?v=9",
    title: "Project record",
    body: "Status, team, milestones, and tasks stay on the same job.",
  },
  {
    src: "/marketing/shot-plan.jpg?v=9",
    title: "Schedule",
    body: "Phases and tasks on the plan, with dates and budget on each row.",
  },
  {
    src: "/marketing/shot-insights.jpg?v=9",
    title: "Project insights",
    body: "Budget and hours on the job, and how spend and time move through the months.",
  },
];

const LEADERSHIP = [
  "One platform for office work and field service",
  "Turn on only the packs you need",
  "Budget, hours, and invoices on the same project",
];

const DELIVERY = [
  "One project for the schedule, the team, and the tasks",
  "Timesheets, expenses, and invoices on that job",
  "Work orders, schedule, and approvals in the same workspace",
];

const BENEFITS = [
  { title: "Visibility across companies and projects", icon: BarChart3 },
  { title: "Decisions from the live book of work", icon: Zap },
  { title: "Delivery, time, and billing in one place", icon: Target },
];

const NAV = [
  {
    label: "Product",
    href: "#product",
    items: [
      { label: "Overview", href: "#product" },
      { label: "Connected workspace", href: "#connected" },
      { label: "Live product tour", href: "#watchnow" },
    ],
  },
  {
    label: "Capabilities",
    href: "#platform",
    items: [
      { label: "PMO modules", href: "#platform" },
      { label: "Project, delivery, and field service", href: "#platform" },
    ],
  },
  {
    label: "How it works",
    href: "#packs",
    items: [
      { label: "Companies to outcomes", href: "#packs" },
      { label: "Inside the tool", href: "#action" },
    ],
  },
  {
    label: "Resources",
    href: "#watchnow",
    items: [
      { label: "Live workspace tours", href: "#watchnow" },
      { label: "Capacity and teams", href: "#watch-resources" },
      { label: "FAQ", href: "#faq" },
    ],
  },
] as const;

export function LandingPage() {
  const { user, isClient } = useAuth();
  const appHref = user ? (isClient ? "/portal" : "/app/home") : "/login";
  const startHref = user ? appHref : "/login";
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    function onHash() {
      setMenuOpen(false);
    }
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  return (
    <div className="mkt">
      <header className="mkt-nav">
        <Link href="/" className="mkt-logo" aria-label="Uhuru">
          <img src="/brand/uhuru-logo.png" alt="Uhuru" className="uhuru-logo" />
        </Link>
        <nav className="mkt-nav-links" aria-label="Marketing">
          {NAV.map((item) => (
            <div className="mkt-nav-item" key={item.label}>
              <a href={item.href}>
                {item.label}
                <ChevronDown size={14} />
              </a>
              <div className="mkt-nav-drop">
                {item.items.map((entry) => (
                  <a key={entry.label} href={entry.href}>
                    {entry.label}
                  </a>
                ))}
              </div>
            </div>
          ))}
        </nav>
        <div className="mkt-nav-actions">
          {user ? (
            <>
              <a href="#demo" className="mkt-text-link">
                Request a demo
              </a>
              <Link href={appHref} className="mkt-cta mkt-cta-sm">
                Open workspace
              </Link>
            </>
          ) : (
            <>
              <a href="#demo" className="mkt-text-link">
                Request a demo
              </a>
              <Link href="/login" className="mkt-text-link">
                Sign in
              </Link>
              <Link href="/start/" className="mkt-cta mkt-cta-sm">
                Get Started
              </Link>
            </>
          )}
          <button
            type="button"
            className="mkt-nav-toggle"
            aria-expanded={menuOpen}
            aria-controls="mkt-mobile-nav"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
            <span>Menu</span>
          </button>
        </div>
        {menuOpen ? (
          <nav className="mkt-nav-drawer" id="mkt-mobile-nav" aria-label="Marketing menu">
            {NAV.map((item) => (
              <div key={item.label}>
                <a href={item.href} onClick={() => setMenuOpen(false)}>
                  {item.label}
                </a>
                {item.items.map((entry) => (
                  <a key={entry.label} href={entry.href} onClick={() => setMenuOpen(false)}>
                    {entry.label}
                  </a>
                ))}
              </div>
            ))}
            <div>
              <a href="#demo" onClick={() => setMenuOpen(false)}>
                Request a demo
              </a>
              {user ? (
                <Link href={appHref} onClick={() => setMenuOpen(false)}>
                  Open workspace
                </Link>
              ) : (
                <>
                  <Link href="/login" onClick={() => setMenuOpen(false)}>
                    Sign in
                  </Link>
                  <Link href="/start/" onClick={() => setMenuOpen(false)}>
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </nav>
        ) : null}
      </header>

      <section className="mkt-hero mkt-hero-cover" id="product">
        <div className="mkt-hero-sky" aria-hidden="true" />
        <div className="mkt-hero-copy">
          <p className="mkt-kicker">One platform. Endless possibilities.</p>
          <h1>
            <span>Turn Projects Into</span>
            <span>Business Outcomes.</span>
          </h1>
          <p className="mkt-lead">
            Uhuru is one modular platform. Enable project management, project delivery, or field service operations
            and run the whole book in one workspace.
          </p>
          <div className="mkt-hero-actions">
            <Link href={startHref} className="mkt-cta">
              Open workspace
              <ArrowRight size={16} />
            </Link>
            <a href="#watchnow" className="mkt-ghost">
              <Play size={14} fill="currentColor" />
              Watch product tour
            </a>
          </div>
        </div>
        <aside className="mkt-hero-benefits">
          {BENEFITS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title}>
                <span>
                  <Icon size={16} />
                </span>
                <p>{item.title}</p>
              </div>
            );
          })}
        </aside>
      </section>

      <LandingPacks />

      <LandingConnected />

      <section className="mkt-band mkt-band-watch" id="resources">
        <div className="mkt-band-inner mkt-band-inner-wide">
          <div className="mkt-watch-head">
            <p className="mkt-kicker">The workspace</p>
            <h2>Run your PMO with complete visibility.</h2>
            <p className="mkt-lead">
            Companies, projects, schedules, timesheets, billing, and field work in one workspace.
            </p>
          </div>
          <LandingTour clips={TOURS} />
        </div>
      </section>

      <section className="mkt-band mkt-band-trust">
        <div className="mkt-band-inner">
          <p>Teams use Uhuru across</p>
          <div className="mkt-trust-row">
            {["Operations", "IT", "Product", "Finance", "Delivery", "Field service"].map((name) => (
              <span key={name}>{name}</span>
            ))}
          </div>
        </div>
      </section>

      <section className="mkt-band mkt-band-platform" id="platform">
        <div className="mkt-band-inner mkt-band-inner-wide">
          <p className="mkt-kicker">Capabilities</p>
          <h2>The capabilities a customer can turn on.</h2>
          <p className="mkt-lead">Project management, project delivery, and field service operations on one workspace.</p>
          <div className="mkt-features">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <article key={feature.title}>
                  <span className="mkt-feature-icon">
                    <Icon size={18} />
                  </span>
                  <h3>{feature.title}</h3>
                  <p>{feature.body}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mkt-band mkt-band-action" id="action">
        <div className="mkt-band-inner mkt-band-inner-wide">
          <p className="mkt-kicker">Inside the tool</p>
          <h2>From one project to the whole book.</h2>
          <p className="mkt-lead">Open a job, run the schedule, then read budget and hours on that same record.</p>
          <div className="mkt-action-grid">
            {ACTION_SHOTS.map((shot) => (
              <article key={shot.title} className="mkt-action-card">
                <div className="mkt-shot">
                  <img src={shot.src} alt={shot.title} />
                </div>
                <h3>{shot.title}</h3>
                <p>{shot.body}</p>
              </article>
            ))}
          </div>
          <div className="mkt-audiences">
            <article>
              <h3>For leadership</h3>
              <ul>
                {LEADERSHIP.map((item) => (
                  <li key={item}>
                    <Check size={16} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
            <article>
              <h3>For delivery teams</h3>
              <ul>
                {DELIVERY.map((item) => (
                  <li key={item}>
                    <Check size={16} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </div>
      </section>

      <LandingFaq />
      <LandingDemo />

      <footer className="mkt-footer">
        <Link href="/" className="mkt-logo" aria-label="Uhuru">
          <img src="/brand/uhuru-logo.png" alt="Uhuru" className="uhuru-logo" />
        </Link>
        <div className="mkt-footer-links">
          <a href="#product">Product</a>
          <a href="#platform">Capabilities</a>
          <a href="#packs">How it works</a>
          <a href="#faq">FAQ</a>
          <a href="#demo">Request a demo</a>
          <Link href="/login">Sign in</Link>
          <Link href="/start/">Start a workspace</Link>
        </div>
        <span>© 2026 Uhuru</span>
      </footer>
    </div>
  );
}
