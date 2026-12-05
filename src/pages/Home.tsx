import { useAppSelector } from '../hooks/useRedux';
import HeroSection from '../components/home/HeroSection';
import BentoFeaturesGrid from '../components/home/BentoFeaturesGrid';
import LiveEncryptionProof from '../components/home/LiveEncryptionProof';
import FinalCtaSection from '../components/home/FinalCtaSection';

export default function Home() {
  const { isAuthenticated } = useAppSelector((state) => state.auth);

  return (
    <div className="mx-auto w-full max-w-[1180px] px-4 sm:px-6">
      <HeroSection isAuthenticated={isAuthenticated} />
      <BentoFeaturesGrid />
      <LiveEncryptionProof />
      <FinalCtaSection isAuthenticated={isAuthenticated} />
    </div>
  );
}
