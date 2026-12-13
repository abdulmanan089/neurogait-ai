import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { downloadBlob, preparePdfPreview } from "./pdf";

function setNavigator(userAgent: string, platform = "", maxTouchPoints = 0) {
  Object.defineProperties(window.navigator, {
    userAgent: { configurable: true, value: userAgent },
    platform: { configurable: true, value: platform },
    maxTouchPoints: { configurable: true, value: maxTouchPoints },
  });
}

describe("PDF download", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("URL", {
      ...URL,
      createObjectURL: vi.fn(() => "blob:neurogait-report"),
      revokeObjectURL: vi.fn(),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  it("opens a PDF without forcing a download on an iPhone", () => {
    setNavigator("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1");
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);

    downloadBlob(new Blob(["pdf"], { type: "application/pdf" }), "report.pdf");

    const link = click.mock.instances[0] as HTMLAnchorElement | undefined;
    expect(link?.target).toBe("_self");
    expect(link?.hasAttribute("download")).toBe(false);
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
  });

  it("uses the tab opened by the original button tap on iOS", () => {
    setNavigator("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1");
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
    const preview = { closed: false, location: { href: "" } } as unknown as Window;

    downloadBlob(new Blob(["pdf"], { type: "application/pdf" }), "report.pdf", preview);

    expect(preview.location.href).toBe("blob:neurogait-report");
    expect(click).not.toHaveBeenCalled();
  });

  it("prepares the iOS preview tab synchronously", () => {
    setNavigator("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1");
    const preview = {
      opener: window,
      document: { title: "", body: { innerText: "" } },
    } as unknown as Window;
    const open = vi.spyOn(window, "open").mockReturnValue(preview);

    expect(preparePdfPreview()).toBe(preview);
    expect(open).toHaveBeenCalledWith("about:blank", "_blank");
    expect(preview.document.title).toBe("Preparing NeuroGait PDF");
    expect(preview.opener).toBeNull();
  });

  it("keeps the normal named PDF download on desktop", () => {
    setNavigator("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36");
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);

    downloadBlob(new Blob(["pdf"], { type: "application/pdf" }), "report.pdf");

    const link = click.mock.instances[0] as HTMLAnchorElement | undefined;
    expect(link?.download).toBe("report.pdf");
    expect(link?.target).toBe("");
    vi.advanceTimersByTime(30_000);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:neurogait-report");
  });

  it("opens PDFs in preview mode on an iPad using a desktop user agent", () => {
    setNavigator("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15", "MacIntel", 5);
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);

    downloadBlob(new Blob(["pdf"], { type: "application/pdf" }), "report.pdf");

    const link = click.mock.instances[0] as HTMLAnchorElement | undefined;
    expect(link?.target).toBe("_self");
    expect(link?.hasAttribute("download")).toBe(false);
  });
});
