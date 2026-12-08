import assert from "node:assert/strict";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, it } from "vitest";
import App from "./App.jsx";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const cleanups = [];

function renderWorkbench() {
  const host = document.createElement("div");
  document.body.append(host);

  let root;
  act(() => {
    root = createRoot(host);
    root.render(<App />);
  });
  cleanups.push(() => root.unmount());

  return host;
}

function compactText(element) {
  assert.ok(element, "Expected element before reading text");
  return element.textContent.replace(/\s+/g, " ").trim();
}

function getSection(label) {
  const section = document.querySelector(`[aria-label="${label}"]`);
  assert.ok(section, `Expected section with aria-label "${label}"`);
  return section;
}

function getButtonByText(text) {
  const button = Array.from(document.querySelectorAll("button")).find((candidate) =>
    compactText(candidate).includes(text),
  );
  assert.ok(button, `Expected button containing "${text}"`);
  return button;
}

function click(button) {
  act(() => {
    button.click();
  });
}

afterEach(() => {
  for (const cleanup of cleanups.splice(0).reverse()) {
    act(() => {
      cleanup();
    });
  }
  document.body.innerHTML = "";
});

describe("exception workbench smoke", () => {
  it("requires recovered sources and fresh approval after a session loses its evidence", () => {
    renderWorkbench();
    const panel = getSection("Recommendation and gates");
    const detail = getSection("Selected exception detail");
    click(getButtonByText("Approve as human"));
    click(getButtonByText("Stage approved action"));
    click(getButtonByText("Simulate missing evidence after restart"));
    assert.equal(detail.querySelectorAll(".evidence-card").length, 0);
    assert.equal(panel.querySelector('[role="status"]'), null);
    assert.match(compactText(panel), /BlockedCitation coverage/);
    assert.equal(getButtonByText("Approve as human").disabled, true);
    assert.equal(getButtonByText("Approval required").disabled, true);
    click(getButtonByText("Capacitor supplier scorecard crossed risk threshold"));
    assert.equal(getButtonByText("Approve as human").disabled, false);
    click(getButtonByText("CTRL-7782 controller boards missed ship commit"));
    click(getButtonByText("Reload cited records"));
    assert.equal(detail.querySelectorAll(".evidence-card").length, 4);
    assert.equal(getButtonByText("Approval required").disabled, true);
    click(getButtonByText("Approve as human"));
    click(getButtonByText("Stage approved action"));
    assert.match(compactText(panel.querySelector('[role="status"]')), /evidence revision 1/);
  });

  it("invalidates both approval and staged receipt when cited evidence changes", () => {
    renderWorkbench();
    click(getButtonByText("Approve as human"));
    click(getButtonByText("Stage approved action"));
    const panel = getSection("Recommendation and gates");
    assert.match(compactText(panel.querySelector('[role="status"]')), /evidence revision 1/);

    click(getButtonByText("Simulate corrected evidence"));
    assert.equal(getButtonByText("Approval required").disabled, true);
    assert.ok(
      panel.querySelector('[role="status"]') === null,
      "Expected stale receipt to be cleared",
    );
    assert.match(compactText(panel.querySelector('[role="alert"]')), /Evidence changed/);

    click(getButtonByText("Capacitor supplier scorecard crossed risk threshold"));
    assert.match(compactText(panel), /Evidence revision 1/);
    assert.equal(getButtonByText("Approval required").disabled, true);
    click(getButtonByText("CTRL-7782 controller boards missed ship commit"));
    click(getButtonByText("Approve as human"));
    click(getButtonByText("Stage approved action"));
    assert.match(compactText(panel.querySelector('[role="status"]')), /evidence revision 2/);
  });

  it("switches exceptions and keeps supplier-facing action behind approval proof gates", () => {
    renderWorkbench();

    const detail = getSection("Selected exception detail");
    assert.equal(
      compactText(detail.querySelector(".detail-header h2")),
      "CTRL-7782 controller boards missed ship commit",
    );

    click(getButtonByText("Capacitor supplier scorecard crossed risk threshold"));

    assert.equal(
      compactText(detail.querySelector(".detail-header h2")),
      "Capacitor supplier scorecard crossed risk threshold",
    );
    assert.match(compactText(detail), /Luma Passive Components/);

    const actionPanel = getSection("Recommendation and gates");
    assert.match(compactText(actionPanel), /supplier corrective-action request/);
    assert.match(compactText(actionPanel), /Proof gates/);
    assert.match(compactText(actionPanel), /Approval token/);

    const gatedAction = getButtonByText("Approval required");
    assert.equal(gatedAction.disabled, true);
    click(gatedAction);
    assert.ok(
      actionPanel.querySelector('[role="status"]') === null,
      "Expected no receipt before approval",
    );

    click(getButtonByText("Approve as human"));
    const approvedAction = getButtonByText("Stage approved action");
    assert.equal(approvedAction.disabled, false);

    click(approvedAction);
    assert.match(
      compactText(actionPanel.querySelector('[role="status"]')),
      /approval token bound to EXC-2026-0520-0149/,
    );
  });
});
