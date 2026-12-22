// chrome and edge offer to install the shop with this event, the dom types do not have it
export interface InstallPromptEvent extends Event {
  prompt: () => Promise<unknown>;
}

let offer: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function setOffer(next: InstallPromptEvent | null) {
  offer = next;
  listeners.forEach((listener) => listener());
}

// the offer can come before react has rendered, so it is caught here and kept until someone asks
export function watchInstallOffer() {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    setOffer(event as InstallPromptEvent);
  });
  window.addEventListener("appinstalled", () => setOffer(null));
}

export const getInstallOffer = () => offer;

export function subscribeInstallOffer(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// an offer can only be used once, whatever the answer
export async function acceptInstallOffer() {
  const current = offer;
  setOffer(null);
  await current?.prompt();
}

// safari on iphone and ipad never offers it, people add the shop from the share menu.
// standalone only exists there, and is true once the shop was opened from the home screen
export function needsShareMenu() {
  return (navigator as Navigator & { standalone?: boolean }).standalone === false;
}
