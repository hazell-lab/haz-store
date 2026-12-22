import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderApp } from "../test/renderApp.tsx";
import { watchInstallOffer } from "../utils/installApp.ts";

watchInstallOffer();

afterEach(() => {
  Reflect.deleteProperty(navigator, "standalone");
  vi.restoreAllMocks();
});

describe("installing the shop", () => {
  it("offers it only once the browser does, and takes the offer away after it is used", async () => {
    renderApp("/cart");
    expect(screen.queryByRole("button", { name: "Install Haz Store" })).not.toBeInTheDocument();

    const prompt = vi.fn(() => Promise.resolve());
    act(() => {
      window.dispatchEvent(Object.assign(new Event("beforeinstallprompt", { cancelable: true }), { prompt }));
    });
    await userEvent.click(screen.getByRole("button", { name: "Install Haz Store" }));
    expect(prompt).toHaveBeenCalledOnce();
    expect(screen.queryByRole("button", { name: "Install Haz Store" })).not.toBeInTheDocument();
  });

  it("explains the share menu on iphones, until the shop runs from the home screen", () => {
    Object.defineProperty(navigator, "standalone", { value: false, configurable: true });
    const { unmount } = renderApp("/cart");
    expect(screen.getByText(/add to home screen/i)).toBeInTheDocument();
    unmount();

    Object.defineProperty(navigator, "standalone", { value: true, configurable: true });
    renderApp("/cart");
    expect(screen.queryByText(/add to home screen/i)).not.toBeInTheDocument();
  });
});

describe("losing the connection", () => {
  it("says so, and says when it is back", async () => {
    const online = vi.spyOn(navigator, "onLine", "get");
    renderApp("/cart");
    expect(screen.queryByText(/you are offline/i)).not.toBeInTheDocument();

    online.mockReturnValue(false);
    act(() => void window.dispatchEvent(new Event("offline")));
    expect(await screen.findByText("You are offline. You can keep browsing.")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Store announcements" })).toHaveTextContent(/you are offline/i);

    online.mockReturnValue(true);
    act(() => void window.dispatchEvent(new Event("online")));
    expect(await screen.findByText("You are back online")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Store announcements" })).toHaveTextContent(/demo store/i);
  });
});
