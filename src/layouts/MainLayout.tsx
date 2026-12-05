import { Outlet, useLocation } from 'react-router';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import InstallPwaBanner from '../components/InstallPwaBanner';
import AmbientMesh from '../components/ui/AmbientMesh';
import App from '../App';

const MainLayout = () => {
  const location = useLocation();
  const isChatRoute = location.pathname.startsWith('/chat');

  return (
    <div className="relative flex min-h-screen flex-col bg-[#05070a] text-[#eef3f6]">
      <AmbientMesh />
      <App />
      {!isChatRoute && <Navbar />}
      <main className="relative z-10 flex-1">
        <Outlet />
      </main>
      {!isChatRoute && <Footer />}
      <InstallPwaBanner />
    </div>
  );
};

export default MainLayout;
