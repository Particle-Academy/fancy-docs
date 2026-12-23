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
