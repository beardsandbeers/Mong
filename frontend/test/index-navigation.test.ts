// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from "vitest";
import "../src/components/data-table";
import "../src/components/tabs";
import { api } from "../src/lib/api";
import { appStore } from "../src/lib/state";
import type { SummaryIndex } from "../src/lib/types";
import { MongApp } from "../src/views/app";
import "../src/views/indexes";
import "../src/views/index-detail";

afterEach(() => {
  document.body.replaceChildren();
  appStore.set({ indexes: [], loaded: false, summary: null, recreated: [] });
  history.replaceState(null, "", "#/indexes");
  vi.restoreAllMocks();
});

it("opens the exact index from the list and preserves it when changing tabs", async () => {
  const first: SummaryIndex = {
    index_id: "first-id",
    name: "default",
    ownership: "replicated",
    namespace: { database: "test", collection: "test" },
    type: "SEARCH",
    type_code: 1,
    lifecycle_state: "READY",
    failure_message: null,
    definition: null,
    active_revision: 1,
    desired_revision: 1,
    generation_id: "first-generation",
    metrics: {} as SummaryIndex["metrics"],
  };
  const second: SummaryIndex = {
    ...first,
    index_id: "second-id",
    generation_id: "second-generation",
    namespace: { database: "travel", collection: "listings" },
  };
  vi.spyOn(api, "metricsSummary").mockResolvedValue({
    connected: true, error: null, indexes: [first, second], alerts: [], rpc: [],
    instance: null, interval: 5, started_at: null, sampled_at: null,
  });
  vi.spyOn(api, "jobs").mockResolvedValue([]);
  vi.spyOn(api, "metricsSeries").mockResolvedValue({ interval: 5, samples: [], annotations: [], now: 0 });

  history.replaceState(null, "", "#/indexes");
  const app = new MongApp();
  document.body.append(app);
  const row = await vi.waitFor(() => {
    const rows = [...app.querySelectorAll<HTMLTableRowElement>("mong-indexes tbody tr")];
    expect(rows).toHaveLength(2);
    return rows[1];
  });
  expect(row.querySelector("td a")?.getAttribute("href")).toBe("#/indexes/default?id=second-id");
  row.cells[1].click();

  await vi.waitFor(() => {
    expect(app.querySelector("mong-index-detail .page__title")?.textContent).toContain("second-id");
  });
  expect(app.querySelectorAll(".nav__index.active")).toHaveLength(1);
  expect(app.querySelector(".nav__index.active")?.textContent).toContain("travel.listings/default");

  [...app.querySelectorAll<HTMLButtonElement>("mong-tabs button")].find((button) => button.textContent?.trim() === "Definition")!.click();
  await vi.waitFor(() => {
    expect(location.hash).toBe("#/indexes/default/definition?id=second-id");
    expect(app.querySelector("mong-index-detail .page__title")?.textContent).toContain("second-id");
  });

  location.hash = "#/indexes/default";
  await vi.waitFor(() => {
    expect(app.querySelector("mong-index-detail .page__title")?.textContent).toContain("first-id");
  });
});
