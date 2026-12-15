import { Nav } from "@/components/nav";
import { Hero } from "@/components/hero";
import { TechStack } from "@/components/tech-stack";
import { Expertise } from "@/components/expertise";
import { Projects } from "@/components/projects";
import { Contact } from "@/components/contact";
import { Intro } from "@/components/intro";
import { Starfield } from "@/components/starfield";
import { CursorTrail } from "@/components/cursor-trail";

export default function Home() {
  return (
    <>
      <Starfield />
      <CursorTrail />
      <main className="relative z-10 min-h-screen bg-transparent">
        <Intro />
        <Nav />
        <Hero />
        <TechStack />
        <Expertise />
        <Projects />
        <Contact />
      </main>
    </>
  );
}
