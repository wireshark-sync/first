const skillGroups = [
  {
    name: "Artificial Intelligence",
    items: ["AI Applications", "Intelligent Monitoring Concepts"],
  },
  {
    name: "Computer Vision",
    items: ["Computer Vision", "Visual Data Interpretation", "Object Detection Fundamentals"],
  },
  {
    name: "Video Analytics",
    items: ["Real-Time Video Analytics Concepts", "Temporal Visual Analysis"],
  },
  {
    name: "Engineering Practices",
    items: ["Technical Documentation", "Requirements Analysis", "Testing and Validation Concepts", "Reliability Evaluation"],
  },
];

export function Expertise() {
  return (
    <section id="expertise" className="bg-secondary/20 px-4 py-20 md:py-28">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 max-w-2xl">
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.16em] text-primary">Technical practice</p>
          <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">Skills &amp; Focus Areas</h2>
          <p className="mt-4 leading-relaxed text-muted-foreground">Areas developed through documented computer-vision project engagement and professional learning.</p>
        </div>
        <div className="grid gap-x-10 md:grid-cols-2">
          {skillGroups.map((group, index) => (
            <article key={group.name} className="border-t border-border/70 py-6">
              <div className="flex gap-5">
                <span className="font-mono text-xs text-muted-foreground/65">0{index + 1}</span>
                <div>
                  <h3 className="font-semibold">{group.name}</h3>
                  <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
                    {group.items.map((skill) => <li key={skill} className="text-sm text-muted-foreground">{skill}</li>)}
                  </ul>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
