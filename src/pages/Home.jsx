import Hero from '../components/sections/home/Hero';
import ChapterPill from '../components/ui/ChapterPill';
import { SITE_NAME } from '../content/site';
import { CTA } from '../content/home';
import { JP_HEADER } from '../content/japanese';
import Statement from '../components/sections/home/Statement';
import ZoomGallery from '../components/sections/home/ZoomGallery';
import SelectedWork from '../components/sections/home/SelectedWork';
import FeaturedProjects from '../components/sections/home/FeaturedProjects';
import Recognition from '../components/sections/home/Recognition';
import Competencies from '../components/sections/home/Competencies';
import JapaneseSection from '../components/sections/home/JapaneseSection';
import ContactCTA from '../components/sections/home/ContactCTA';

const byHeading = (id) => () => document.getElementById(id)?.closest('section');
const CHAPTERS = [
  { label: SITE_NAME, find: byHeading('hero-title') },
  { label: 'Introduction', find: () => document.querySelector('[aria-label="Introduction"]') },
  { label: 'Selected work', find: byHeading('work-title') },
  { label: 'In depth', find: byHeading('featured-title') },
  { label: 'Recognition', find: byHeading('recognition-title') },
  { label: 'Capabilities', find: byHeading('competencies-title') },
  { label: JP_HEADER.subtitle.replace(/[()]/g, ''), find: () => document.querySelector(`[aria-label="${JP_HEADER.title}"]`) },
  { label: CTA.primary, find: byHeading('cta-title') },
];

const Home = () => (
  <>
    <Hero />
    <Statement />
    <ZoomGallery />
    <SelectedWork />
    <FeaturedProjects />
    <Recognition />
    <Competencies />
    <JapaneseSection />
    <ContactCTA />
    <ChapterPill chapters={CHAPTERS} />
  </>
);

export default Home;
