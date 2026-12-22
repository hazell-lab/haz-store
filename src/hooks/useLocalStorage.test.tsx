import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useLocalStorage } from "./useLocalStorage.ts";

describe("useLocalStorage", () => {
  it("reads, writes and falls back on broken json", () => {
    window.localStorage.setItem("key", "{broken");
    const { result } = renderHook(() => useLocalStorage<number[]>("key", []));
    expect(result.current[0]).toEqual([]);
    act(() => result.current[1]([1, 2]));
    expect(result.current[0]).toEqual([1, 2]);
    expect(window.localStorage.getItem("key")).toBe("[1,2]");
  });

  it("follows changes from another tab", () => {
    const { result } = renderHook(() => useLocalStorage<number[]>("key", []));
    act(() => {
      window.localStorage.setItem("key", "[7]");
      window.dispatchEvent(new StorageEvent("storage", { key: "key" }));
    });
    expect(result.current[0]).toEqual([7]);
  });

  it("goes back to the starting value when another tab clears storage", () => {
    const { result } = renderHook(() => useLocalStorage<number[]>("key", []));
    act(() => result.current[1]([1, 2]));
    act(() => {
      window.localStorage.clear();
      // a clear() in another tab fires a storage event with no key
      window.dispatchEvent(new StorageEvent("storage", { key: null }));
    });
    expect(result.current[0]).toEqual([]);
  });

  it("ignores changes to other keys", () => {
    const { result } = renderHook(() => useLocalStorage<number[]>("key", []));
    act(() => result.current[1]([1]));
    act(() => {
      window.localStorage.setItem("other", "[9]");
      window.dispatchEvent(new StorageEvent("storage", { key: "other" }));
    });
    expect(result.current[0]).toEqual([1]);
  });
});
