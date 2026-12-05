import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import NossaCausa from "@/components/NossaCausa";
import Servicos from "@/components/Servicos";
import Cases from "@/components/Cases";
import Parcerias from "@/components/Parcerias";
import Contato from "@/components/Contato";
import PageBackground from "@/components/PageBackground";

export default function Home() {
  return (
    <div className="relative isolate min-h-screen overflow-x-clip font-sans text-white">
      <PageBackground />
      <div id="landing-content" className="relative z-10">
        <Navbar />
        <Hero />
        <NossaCausa />
        <Servicos />
        <Cases />
        <Parcerias />
        <Contato />
      </div>
    </div>
  );
}
