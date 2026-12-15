import { Award, BriefcaseBusiness, CalendarDays } from "lucide-react";

const engagements = [
  {
    project: "LAKSHYA AI",
    collaboration: "Indian Army collaboration · Rangiya region, Assam",
    certificate: "LAKSHYA AI — Computer Vision Developer engagement certificate",
  },
  {
    project: "DRISHTI AI",
    collaboration: "Northeast Frontier Railway and IIT Guwahati collaboration",
    certificate: "DRISHTI AI — Computer Vision Developer engagement certificate",
  },
];

export function Experience() {
  return (
    <section id="experience" className="px-4 py-20 md:py-28">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 max-w-2xl">
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.16em] text-primary">Professional experience</p>
          <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">Experience &amp; Certifications</h2>
          <p className="mt-4 leading-relaxed text-muted-foreground">One certified role and period, associated with two project engagements.</p>
        </div>

        <article className="grid gap-6 border-y border-border/70 py-7 md:grid-cols-[minmax(0,1.1fr)_minmax(280px,.9fr)] md:gap-12 md:py-9">
          <div>
            <div className="flex items-start gap-4">
              <span className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center border border-primary/20 bg-primary/5 text-primary"><BriefcaseBusiness size={16}/></span>
              <div>
                <h3 className="text-xl font-semibold">Computer Vision Developer</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Technology Innovation Hub (TIH), IIT Guwahati Technology Innovation and Development Foundation (IITG TIDF)</p>
                <p className="mt-3 inline-flex items-center gap-2 text-xs text-muted-foreground"><CalendarDays size={13}/>September 2026 – November 2026</p>
              </div>
            </div>
            <div className="mt-7 space-y-3 md:ml-[52px]">
              {engagements.map((engagement, index) => (
                <div key={engagement.project} className="grid gap-1 border-l border-primary/30 pl-4 sm:grid-cols-[130px_minmax(0,1fr)] sm:gap-4">
                  <span className="text-xs font-semibold tracking-wide text-primary">0{index + 1} / {engagement.project}</span>
                  <span className="text-sm text-muted-foreground">{engagement.collaboration}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-border/60 pt-6 md:border-l md:border-t-0 md:pl-8 md:pt-0">
            <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold"><Award size={15} className="text-primary"/>Engagement certificates</h3>
            <ul className="space-y-3">
              {engagements.map((engagement) => (
                <li key={engagement.certificate} className="flex items-start gap-3 text-sm text-muted-foreground">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary/60"/>
                  {engagement.certificate}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground/75">Certificate descriptions are listed for reference. Digital certificate files are not currently available in this project.</p>
          </div>
        </article>
      </div>
    </section>
  );
}
