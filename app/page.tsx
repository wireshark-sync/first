import { Nav } from "@/components/nav";
import { Hero } from "@/components/hero";
import { TechStack } from "@/components/tech-stack";
import { Expertise } from "@/components/expertise";
import { Projects } from "@/components/projects";
import { Contact } from "@/components/contact";
import { Intro } from "@/components/intro";
import { Starfield } from "@/components/starfield";

export default function Home() {
  return (
    <>
      <Starfield />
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
