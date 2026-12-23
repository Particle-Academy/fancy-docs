// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { DocViewer } from "../src";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// No chart renderer installed, so a chart block shows its placeholder.
vi.mock("@particle-academy/fancy-echarts", () => ({ EChart: undefined }));

const doc = {
  blocks: [
    { type: "paragraph", runs: [{ text: "Hello" }, { text: "link", link: "https://example.com" }] },
    { type: "table", rows: [{ header: true, cells: [{ text: "A" }] }, { cells: [{ text: "1" }] }] },
    { type: "chart", option: { xAxis: { type: "category", data: ["A"] }, yAxis: {}, series: [{ type: "bar", data: [1] }] } },
  ],
};

let cleanup = () => {};
async function mount() {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => root.render(<DocViewer frame={false} doc={doc as never} />));
  await act(async () => void (await vi.waitFor(() => expect(host.textContent).toContain("install @particle-academy/fancy-echarts"))));
  cleanup = () => {
    act(() => root.unmount());
    host.remove();
  };
  return host;
}
afterEach(() => cleanup());

/** What CSS computes for `value` when only `tokens` are set. jsdom does not substitute var(). */
function resolve(value: string, tokens: Record<string, string> = {}): string {
  const inner = /var\(\s*(--[\w-]+)\s*,([^()]*)\)/;
  for (let m = inner.exec(value); m; m = inner.exec(value)) value = value.replace(m[0], tokens[m[1]!] ?? m[2]!.trim());
  return value;
}

describe("the viewer around it", () => {
  it("paints the colours it always did with no token, and the token when one is set", async () => {
    const host = await mount();
    const desk = host.querySelector<HTMLElement>("[data-fancy-docs-viewer]")!.getAttribute("style")!;
    const box = [...host.querySelectorAll("div")].findLast((d) => d.textContent!.startsWith("Chart (install"))!.getAttribute("style")!;

    expect(resolve(desk)).toMatch(/background: ?(#E5E7EB|rgb\(229, 231, 235\))/);
    expect(resolve(box)).toMatch(/dashed (#9CA3AF|rgb\(156, 163, 175\))/);
    expect(resolve(box)).toMatch(/color: ?(#6B7280|rgb\(107, 114, 128\))/);

    expect(resolve(desk, { "--fancy-surface-muted": "MUTED" })).toMatch(/background: ?MUTED/);
    expect(resolve(desk, { "--fancy-surface-muted": "MUTED", "--fancy-docs-desk": "DESK" })).toMatch(/background: ?DESK/);
    const themed = resolve(box, { "--fancy-border-strong": "LINE", "--fancy-text-muted": "TEXT" });
    expect(themed).toContain("dashed LINE");
    expect(themed).toMatch(/color: ?TEXT/);
  });
});

describe("the document", () => {
  it("keeps its own colours whatever the host's theme", async () => {
    const host = await mount();
    const page = host.querySelector<HTMLElement>("[data-fancy-docs-page]")!;
    expect(page.style.background).toBe("rgb(255, 255, 255)");
    expect(page.style.color).toBe("rgb(0, 0, 0)");
    expect(page.querySelector("table")!.outerHTML).not.toContain("var(--fancy");
    expect(page.querySelector("a")!.outerHTML).not.toContain("var(--fancy");
  });
});
