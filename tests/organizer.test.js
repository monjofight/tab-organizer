import test from "node:test";
import assert from "node:assert/strict";

import { matchesAny } from "../src/tabs.js";
import { validateLayout } from "../src/layout.js";
import { pickTargetWindow, planLayout, applyLayout } from "../src/organizer.js";
import { BRIDGE_ORIGIN, handleBridgeMessage } from "../src/bridge.js";

test("matchesAny matches valid URL prefixes safely", () => {
  assert.equal(matchesAny("https://github.com/monjofight", ["https://github.com"]), true);
  assert.equal(matchesAny("https://example.com", ["https://github.com"]), false);
  assert.equal(matchesAny(undefined, ["https://github.com"]), false);
  assert.equal(matchesAny("https://github.com", [""]), false);
});

test("validateLayout normalizes valid layout and rejects invalid ones", () => {
  const normalized = validateLayout([
    { title: "Dev", urlPrefixes: ["https://github.com"] },
    { title: "Social", color: "pink", urlPrefixes: ["https://x.com"], collapsed: true },
  ]);
  assert.deepEqual(normalized, [
    { title: "Dev", color: "grey", urlPrefixes: ["https://github.com"], collapsed: false },
    { title: "Social", color: "pink", urlPrefixes: ["https://x.com"], collapsed: true },
  ]);

  assert.throws(() => validateLayout([]), /1件以上/);
  assert.throws(() => validateLayout([{ title: "", urlPrefixes: ["https://a.com"] }]), /title/);
  assert.throws(() => validateLayout([{ title: "Bad", color: "neon", urlPrefixes: ["https://a.com"] }]), /color/);
});

test("pickTargetWindow selects the normal window with the most matching tabs", () => {
  const layout = [{ title: "Dev", color: "blue", urlPrefixes: ["https://github.com"] }];
  const tabs = [
    { id: 1, windowId: 10, windowType: "app", url: "https://github.com/a" },
    { id: 2, windowId: 20, windowType: "normal", url: "https://github.com/b" },
    { id: 3, windowId: 30, windowType: "normal", url: "https://github.com/c" },
    { id: 4, windowId: 30, windowType: "normal", url: "https://github.com/d" },
  ];
  assert.equal(pickTargetWindow(tabs, layout), 30);
});

test("planLayout assigns each tab to at most one group (first match wins)", () => {
  const layout = [
    { title: "Specific", color: "blue", urlPrefixes: ["https://docs.google.com/spreadsheets/d/abc"] },
    { title: "General", color: "green", urlPrefixes: ["https://docs.google.com"] },
  ];
  const tabs = [
    { id: 1, title: "Sheet", url: "https://docs.google.com/spreadsheets/d/abc/edit" },
    { id: 2, title: "Doc", url: "https://docs.google.com/document/d/xyz/edit" },
  ];
  const plan = planLayout(tabs, layout);
  assert.deepEqual(plan[0].tabs.map((t) => t.id), [1]);
  assert.deepEqual(plan[1].tabs.map((t) => t.id), [2]);
});

test("applyLayout executes grouping, reopens app tabs, and orders groups", async () => {
  const calls = [];
  let nextGroupId = 100;
  globalThis.chrome = {
    windows: {
      async getAll() {
        return [
          {
            id: 1,
            type: "normal",
            tabs: [
              { id: 10, index: 0, pinned: true, title: "Pinned", url: "https://mail.google.com" },
              { id: 11, index: 1, pinned: false, title: "GitHub", url: "https://github.com/org/repo" },
            ],
          },
          {
            id: 2,
            type: "app",
            tabs: [{ id: 12, index: 0, pinned: false, title: "X App", url: "https://x.com/home" }],
          },
        ];
      },
    },
    tabs: {
      async create(opts) {
        calls.push(["tabs.create", opts]);
        return { id: 99, ...opts };
      },
      async remove(id) {
        calls.push(["tabs.remove", id]);
      },
      async group(opts) {
        calls.push(["tabs.group", opts]);
        return ++nextGroupId;
      },
      async query({ pinned }) {
        return pinned ? [{ id: 10 }] : [];
      },
    },
    tabGroups: {
      async query() {
        return [];
      },
      async update(groupId, props) {
        calls.push(["tabGroups.update", groupId, props]);
      },
      async move(groupId, props) {
        calls.push(["tabGroups.move", groupId, props]);
      },
    },
  };

  const layout = [
    { title: "Dev", color: "blue", urlPrefixes: ["https://github.com"] },
    { title: "Social", color: "pink", urlPrefixes: ["https://x.com"], collapsed: true },
  ];

  const dry = await applyLayout(layout, { dryRun: true });
  assert.equal(dry.targetWindowId, 1);
  assert.equal(dry.groups[0].tabs.length, 1);
  assert.equal(dry.groups[1].tabs[0].windowType, "app");
  assert.equal(calls.length, 0);

  const res = await applyLayout(layout);
  assert.deepEqual(res, {
    targetWindowId: 1,
    result: [
      { title: "Dev", count: 1 },
      { title: "Social", count: 1 },
    ],
  });
  // PWA tab was reopened in normal window 1 and original tab 12 removed
  assert.deepEqual(calls[2], ["tabs.create", { windowId: 1, url: "https://x.com/home", active: false }]);
  assert.deepEqual(calls[3], ["tabs.remove", 12]);
  // Groups moved in reverse order to index 1 (right after 1 pinned tab)
  assert.deepEqual(calls.slice(-2), [
    ["tabGroups.move", 102, { windowId: 1, index: 1 }],
    ["tabGroups.move", 101, { windowId: 1, index: 1 }],
  ]);

  delete globalThis.chrome;
});

test("handleBridgeMessage enforces origin and dispatches actions", async () => {
  await assert.rejects(
    () => handleBridgeMessage({ action: "ping" }, { origin: "https://evil.example" }),
    /受け付けない送り元/,
  );
  await assert.rejects(
    () => handleBridgeMessage({ action: "unknownAction" }, { origin: BRIDGE_ORIGIN }),
    /知らない操作/,
  );
  const res = await handleBridgeMessage({ action: "ping" }, { origin: BRIDGE_ORIGIN });
  assert.deepEqual(res, { status: "ok" });
});
