import { useEffect } from "react";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Products from "./components/Products";
import WhyUs from "./components/WhyUs";
import Gallery from "./components/Gallery";
import Location from "./components/Location";
import ChatWidget from "./components/ChatWidget";
import { business } from "./config/business";
import { initScrollRevealFallback } from "./utils/scrollReveal";

export default function App() {
  useEffect(() => initScrollRevealFallback(), []);

  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Products />
        <WhyUs />
        <Gallery />
        <Location />
      </main>
      <footer className="bg-night px-4 pb-[max(5.25rem,calc(env(safe-area-inset-bottom,0px)+4.5rem))] pt-6 text-center text-sm text-blue-200/80 sm:py-6">
        © {new Date().getFullYear()} {business.name} · NIT {business.nit} · {business.city}
      </footer>
      <ChatWidget />
    </>
  );
}
