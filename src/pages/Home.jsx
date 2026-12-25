import Header from '../components/Header.jsx';
import GreetingBar from '../components/GreetingBar.jsx';
import Hero from '../components/Hero.jsx';
import TrustStrip from '../components/TrustStrip.jsx';
import ProfileSection from '../components/ProfileSection.jsx';
import Collection from '../components/Collection.jsx';
import CraftSection from '../components/CraftSection.jsx';
import Lookbook from '../components/Lookbook.jsx';
import ExclusiveSection from '../components/ExclusiveSection.jsx';
import Concierge from '../components/Concierge.jsx';
import Footer from '../components/Footer.jsx';
import WhatsAppFab from '../components/WhatsAppFab.jsx';
import CartDrawer from '../components/CartDrawer.jsx';

export default function Home() {
  return (
    <>
      <GreetingBar />
      <Header />
      <main>
        <Hero />
        <TrustStrip />
        <ProfileSection />
        <Collection />
        <CraftSection />
        <Lookbook />
        <ExclusiveSection />
        <Concierge />
      </main>
      <Footer />
      <WhatsAppFab />
      <CartDrawer />
    </>
  );
}
