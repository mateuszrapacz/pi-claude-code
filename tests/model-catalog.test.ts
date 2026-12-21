import assert from "node:assert/strict";
import test from "node:test";
import {
  CLAUDE_CODE_MODELS,
  modelFromDiscovery,
  nativeModel,
  supportsDisabledThinking,
  supportsNativeToolChanges,
} from "../src/model-catalog.ts";

test("fallback catalog matches Claude Code's selectable model families", () => {
  assert.deepEqual(
    CLAUDE_CODE_MODELS.map((model) => model.id),
    [
      "default",
      "claude-opus-5-6",
      "claude-opus-5-5",
      "claude-fable-5-1",
      "claude-sonnet-5-6",
      "claude-haiku-4-5-20251001",
    ],
  );
  assert.equal(nativeModel("default"), "default");
  assert.equal(nativeModel("claude-opus-5-6"), "opus");
  assert.equal(nativeModel("claude-opus-5-5"), "claude-opus-5-5");
  assert.equal(nativeModel("claude-sonnet-5-6"), "sonnet");
  assert.equal(nativeModel("claude-sonnet-5"), "claude-sonnet-5");
  assert.equal(supportsNativeToolChanges("default"), true);
  assert.equal(supportsNativeToolChanges("claude-opus-5-5"), true);
  assert.equal(supportsNativeToolChanges("claude-fable-5-1"), true);
  assert.equal(supportsNativeToolChanges("claude-sonnet-5"), false);
});

test("describes the 5.6 models with their published limits and prices", () => {
  const expected = [
    ["opus", "claude-opus-5-6", "Claude Opus 5.6", { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 }],
    ["sonnet", "claude-sonnet-5-6", "Claude Sonnet 5.6", { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 }],
  ] as const;
  for (const [value, resolvedModel, name, cost] of expected) {
    const model = modelFromDiscovery({
      value,
      resolvedModel,
      displayName: name,
      description: "For complex work and everyday tasks",
      supportsAdaptiveThinking: true,
    });
    assert.equal(model.id, resolvedModel);
    assert.equal(model.name, name);
    assert.deepEqual(model.cost, cost);
    assert.equal(model.contextWindow, 500_000);
    assert.equal(model.maxTokens, 128_000);
    assert.deepEqual(model.promptCache, { short: 300, long: 3600 });
    assert.equal(model.thinkingLevelMap?.off, null);
    assert.equal(supportsDisabledThinking(model.id), false);
    assert.equal(supportsNativeToolChanges(model.id), true);
  }
});

test("maps discovered aliases to stable canonical Pi model ids", () => {
  const opus = modelFromDiscovery({
    value: "opus[1m]",
    resolvedModel: "claude-opus-5-5[1m]",
    displayName: "Opus (1M context)",
    description: "Opus 5.5 with 1M context",
    supportsEffort: true,
    supportedEffortLevels: ["low", "high", "max"],
    supportsAdaptiveThinking: true,
  });
  assert.equal(opus.id, "claude-opus-5-5");
  assert.equal(opus.name, "Claude Opus 5.5");
  assert.deepEqual(opus.cost, { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 });
  assert.deepEqual(opus.thinkingLevelMap, {
    off: null,
    minimal: null,
    low: "low",
    medium: "medium",
    high: "high",
    xhigh: "xhigh",
    max: "max",
  });

  const future = modelFromDiscovery({
    value: "future",
    resolvedModel: "claude-future-1",
    displayName: "Future",
    description: "A newly available model",
  });
  assert.equal(future.id, "claude-future-1");
  assert.equal(future.cost.input, 0);
});

test("caps Claude Code context windows at 500K without raising smaller windows", () => {
  const future = modelFromDiscovery({
    value: "claude-future-long-context",
    displayName: "Future",
    description: "Future with 1M context",
  });
  assert.equal(future.contextWindow, 500_000);
  assert.equal(CLAUDE_CODE_MODELS.find((model) => model.id === "default")?.contextWindow, 500_000);
  assert.equal(CLAUDE_CODE_MODELS.find((model) => model.id === "claude-haiku-4-5-20251001")?.contextWindow, 200_000);
  const haiku55 = modelFromDiscovery({ value: "claude-haiku-5-5", displayName: "Haiku", description: "Haiku 5.5" });
  assert.equal(haiku55.contextWindow, 300_000);
});
