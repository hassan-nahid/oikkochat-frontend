import { Outlet, useLocation } from 'react-router';
import { Capacitor } from '@capacitor/core';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import InstallPwaBanner from '../components/InstallPwaBanner';
import AmbientMesh from '../components/ui/AmbientMesh';
import App from '../App';

const MainLayout = () => {
  const location = useLocation();
  const isChatRoute = location.pathname.startsWith('/chat');
  const isNativeApp = Capacitor.isNativePlatform();
  const hideWebChrome = isChatRoute || isNativeApp;

  return (
    <div className="relative flex min-h-screen flex-col bg-[#05070a] text-[#eef3f6]">
      <AmbientMesh />
      <App />
      {!hideWebChrome && <Navbar />}
      <main className="relative z-10 flex-1">
        <Outlet />
      </main>
      {!hideWebChrome && <Footer />}
      {!isNativeApp && <InstallPwaBanner />}
    </div>
  );
};

export default MainLayout;
