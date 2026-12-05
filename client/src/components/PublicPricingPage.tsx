import PublicHeader from "./PublicHeader";
import PricingPage from "./PricingPage";

export default function PublicPricingPage() {
  return <div className="landing-page"><PublicHeader /><main><PricingPage goHome={async () => { window.location.assign("/workspace"); }} /></main></div>;
}
