"use client";

import { useState } from "react";
import { ChevronDown, Eye, MapPin } from "lucide-react";

type Project = {
  number: string;
  title: string;
  category: string;
  role: string;
  partners: string;
  location?: string;
  summary: string;
  focus: string[];
  learning: string;
};

const projects: Project[] = [
  {
    number: "01",
    title: "LAKSHYA AI",
    category: "Artificial Intelligence / Computer Vision",
    role: "Computer Vision Developer",
    partners: "Indian Army · Technology Innovation Hub, IITG TIDF",
    location: "Rangiya Region, Assam, India",
    summary: "An AI-focused engagement associated with an Indian Army collaboration in the Rangiya region. The documented focus spans AI-based surveillance, real-time video analytics, object detection, and intelligent visual monitoring.",
    focus: ["Artificial Intelligence", "Computer Vision", "Object Detection", "Real-Time Video Analytics", "Intelligent Visual Monitoring", "Visual Data Interpretation"],
    learning: "Developed an understanding of computer-vision monitoring concepts, object-detection fundamentals, system reliability, and responsible interpretation of AI-generated outputs.",
  },
  {
    number: "02",
    title: "DRISHTI AI",
    category: "Computer Vision / Research Collaboration",
    role: "Computer Vision Developer",
    partners: "Northeast Frontier Railway · IIT Guwahati · Technology Innovation Hub, IITG TIDF",
    summary: "A collaborative initiative of Northeast Frontier Railway and IIT Guwahati, representing a computer-vision engagement in a railway-sector industrial research environment.",
    focus: ["Computer Vision", "Image Processing Fundamentals", "Video Processing Concepts", "Object Detection Fundamentals", "Visual Data Interpretation", "Evaluation and Reliability"],
    learning: "Explored how visual data quality, environmental variability, detection limitations, validation, and technical documentation shape computer-vision work in railway-related settings.",
  },
];

function ProjectDetails({ project }: { project: Project }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <article className="group border-t border-border/70 py-7 first:border-t-0 md:py-9">
      <div className="grid gap-5 md:grid-cols-[70px_minmax(0,1fr)_auto] md:gap-8">
        <p className="font-mono text-sm text-muted-foreground/70">{project.number}</p>
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-primary">{project.category}</p>
          <h3 className="text-2xl font-semibold tracking-tight md:text-3xl">{project.title}</h3>
          <p className="mt-3 max-w-3xl leading-relaxed text-muted-foreground">{project.summary}</p>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
            <span>{project.role}</span>
            <span>{project.partners}</span>
            {project.location && <span className="inline-flex items-center gap-1"><MapPin size={12}/>{project.location}</span>}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {project.focus.map((item) => <span key={item} className="border border-border/70 px-2.5 py-1 text-[11px] text-muted-foreground">{item}</span>)}
          </div>
          <div className="mt-5 border-l-2 border-primary/30 pl-4">
            <p className="text-xs font-medium text-foreground">Professional learning</p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{project.learning}</p>
          </div>
        </div>
        <button type="button" className="inline-flex h-fit items-center gap-2 text-xs text-muted-foreground transition-colors hover:text-foreground md:justify-self-end" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          <Eye size={14}/>{expanded ? "Less detail" : "Project detail"}<ChevronDown size={13} className={`transition-transform ${expanded ? "rotate-180" : ""}`} />
        </button>
      </div>
      {expanded && (
        <div className="mt-6 grid gap-4 border-t border-border/50 pt-5 md:ml-[102px] md:grid-cols-2">
          <div><h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Documented technical focus</h4><p className="mt-2 text-sm leading-relaxed text-muted-foreground">This portfolio summary reflects the engagement focus and learning areas provided. It does not claim a specific deployed model, implementation task, operational capability, or measured performance.</p></div>
          <div><h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Engagement</h4><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Certified Computer Vision Developer engagement, 01 September 2026 – 30 November 2026, through Technology Innovation Hub (TIH), IITG TIDF.</p></div>
        </div>
      )}
    </article>
  );
}

export function Projects() {
  return (
    <section id="projects" className="px-4 py-20 md:py-28">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 max-w-2xl">
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.16em] text-primary">Selected engagements</p>
          <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">Computer Vision Projects</h2>
          <p className="mt-4 leading-relaxed text-muted-foreground">Two certified project engagements focused on computer vision, visual analytics, and institutional collaboration.</p>
        </div>
        <div className="border-b border-border/70">{projects.map((project) => <ProjectDetails key={project.number} project={project}/>)}</div>
      </div>
    </section>
  );
}
