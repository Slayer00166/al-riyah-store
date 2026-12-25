import Header from '../components/Header.jsx';
import Hero from '../components/Hero.jsx';
import TrustStrip from '../components/TrustStrip.jsx';
import ProfileSection from '../components/ProfileSection.jsx';
import Collection from '../components/Collection.jsx';
import CraftSection from '../components/CraftSection.jsx';
import Lookbook from '../components/Lookbook.jsx';
import Concierge from '../components/Concierge.jsx';
import Footer from '../components/Footer.jsx';
import WhatsAppFab from '../components/WhatsAppFab.jsx';
import CartDrawer from '../components/CartDrawer.jsx';

export default function Home() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <TrustStrip />
        <ProfileSection />
        <Collection />
        <CraftSection />
        <Lookbook />
        <Concierge />
      </main>
      <Footer />
      <WhatsAppFab />
      <CartDrawer />
    </>
  );
}
