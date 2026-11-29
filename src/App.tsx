import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { CvOverlay } from "./cv/CvOverlay";
import { CvPage } from "./cv/CvPage";
import { Story } from "./story/Story";

export function App() {
  return (
    <>
      <Header />
      <Hero />
      <Story />
      <CvPage />
      <CvOverlay />
    </>
  );
}
