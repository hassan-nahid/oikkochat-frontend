import { Outlet } from "react-router"
import Navbar from "../components/Navbar";
// import Footer from "../components/Footer";
import App from "../App";

const MainLayout = () => {
  return (
    <>
        <App />
        <Navbar />
        <main className="flex-1">
          <Outlet/>
        </main>
        {/* <Footer /> */}
    </>
  )
}
export default MainLayout