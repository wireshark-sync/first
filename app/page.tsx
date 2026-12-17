import { Nav } from "@/components/nav";
import { Hero } from "@/components/hero";
import { Expertise } from "@/components/expertise";
import { Projects } from "@/components/projects";
import { Gallery } from "@/components/gallery";
import { Experience } from "@/components/experience";
import { Contact } from "@/components/contact";
import { Intro } from "@/components/intro";
import { Starfield } from "@/components/starfield";
import { CursorTrail } from "@/components/cursor-trail";
import { MiniAyush } from "@/components/mini-ayush";
import { ContentProtection } from "@/components/content-protection";

export default function Home() {
  return (
    <>
      <Starfield />
      <CursorTrail />
      <ContentProtection />
      <main className="relative z-10 min-h-screen bg-transparent">
        <Intro />
        <Nav />
        <Hero />
        <Expertise />
        <Projects />
        <Gallery />
        <Experience />
        <Contact />
      </main>
      <MiniAyush />
    </>
  );
}
