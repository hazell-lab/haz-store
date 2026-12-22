import { useSyncExternalStore } from "react";
import { acceptInstallOffer, getInstallOffer, needsShareMenu, subscribeInstallOffer } from "../utils/installApp.ts";

// only there when this browser can really install the shop, and gone once it has
export function InstallApp() {
  const offer = useSyncExternalStore(subscribeInstallOffer, getInstallOffer);

  if (offer) {
    return (
      <li>
        <button type="button" className="footer-install" onClick={acceptInstallOffer}>
          Install Haz Store
        </button>
      </li>
    );
  }
  if (needsShareMenu()) {
    return <li className="footer-install-note">To install the shop, open the share menu and choose Add to Home Screen.</li>;
  }
  return null;
}
