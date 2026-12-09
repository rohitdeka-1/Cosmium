import { CosmiumNav, CoverStrip } from "./CosmiumBrand";
import PublicFooter from "./PublicFooter";
import PricingPage from "./PricingPage";

export default function PublicPricingPage() {
  return (
    <div className="cos-home cos-pricing" id="top">
      <CosmiumNav pricing />
      <main>
        <PricingPage goHome={async () => { window.location.assign("/workspace"); }} />
        <div className="price-art" aria-hidden="true">
          <CoverStrip />
          <img src="/cosmium-bust.webp" loading="lazy" alt="" />
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
