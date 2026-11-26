import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Products from "./components/Products";
import WhyUs from "./components/WhyUs";
import Location from "./components/Location";
import ChatWidget from "./components/ChatWidget";
import { business } from "./config/business";

export default function App() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Products />
        <WhyUs />
        <Location />
      </main>
      <footer className="bg-night py-6 text-center text-sm text-blue-200/80">
        © {new Date().getFullYear()} {business.name} · NIT {business.nit} · {business.city}
      </footer>
      <ChatWidget />
    </>
  );
}



