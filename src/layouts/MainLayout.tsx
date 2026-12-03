import { Outlet, useLocation } from "react-router";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import InstallPwaBanner from "../components/InstallPwaBanner";
import App from "../App";

const MainLayout = () => {
  const location = useLocation();
  const isChatRoute = location.pathname.startsWith("/chat");

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0E14]">
      <App />
      {!isChatRoute && <Navbar />}
      <main className="flex-1">
        <Outlet />
      </main>
      {!isChatRoute && <Footer />}
      <InstallPwaBanner />
    </div>
  );
};

export default MainLayout;
