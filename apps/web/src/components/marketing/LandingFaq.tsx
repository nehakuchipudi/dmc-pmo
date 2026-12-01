"use client";

const QUESTIONS = [
  {
    q: "What is Uhuru?",
    a: "Uhuru is one workspace for companies, projects, schedules, billing, and field service. Turn on project management, project delivery, or service operations. The same record holds the client, the plan, the time, and the invoice.",
  },
  {
    q: "What happens on a product walkthrough?",
    a: "We open the live workspace and walk the boards you care about: companies, projects, the schedule, billing, resources, and service work. It is the same product, not a slide deck.",
  },
  {
    q: "Who should join the session?",
    a: "PMO leads, delivery managers, and a finance or operations partner if you want cost and invoices in view. One hour is enough for a first pass.",
  },
  {
    q: "Do we need to load our own data first?",
    a: "No. The walkthrough uses a sample book of companies, projects, schedules, and invoices. We can talk through how your records would land.",
  },
  {
    q: "Can we start with one company?",
    a: "Yes. Most teams start with one company and its projects, then add people, billing, and field work as the rhythm settles.",
  },
  {
    q: "How do we follow up after the form?",
    a: "Submit a request below with the company and the boards you want to see. We save it here and use that note to prepare the walkthrough.",
  },
] as const;

export function LandingFaq() {
  return (
    <section className="mkt-band mkt-band-faq" id="faq">
      <div className="mkt-band-inner mkt-band-inner-wide">
        <p className="mkt-kicker">FAQ</p>
        <h2>Answers before you book time.</h2>
        <p className="mkt-lead">A short read on the workspace, the walkthrough, and what to send with a demo request.</p>
        <div className="mkt-faq-list">
          {QUESTIONS.map((item) => (
            <details key={item.q} className="mkt-faq-item">
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
