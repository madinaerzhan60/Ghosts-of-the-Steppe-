import { test } from "node:test";
import assert from "node:assert/strict";
import { flowReducer, INITIAL_FLOW, type Flow } from "../src/room/roomFlow.ts";

/** prologue -> title -> choosing (the title ends by itself, which is the "advance" action). */
const intoChoosing = (flow: Flow): Flow => flowReducer(flowReducer(flow, { type: "continue" }), { type: "advance" });

test("the story runs prologue -> four seasons (title, choosing, reacting) -> epilogue -> bridge -> ending", () => {
  let flow: Flow = INITIAL_FLOW;
  assert.equal(flow.phase, "prologue");
  flow = flowReducer(flow, { type: "continue" });
  for (let season = 0; season < 4; season++) {
    assert.equal(flow.phase, "title");
    assert.equal(flow.choices.length, season, "the title is for the season about to start");
    flow = flowReducer(flow, { type: "advance" });
    assert.equal(flow.phase, "choosing");
    assert.equal(flow.choices.length, season);
    flow = flowReducer(flow, { type: "choose", choice: "B" });
    assert.equal(flow.phase, "reacting");
    flow = flowReducer(flow, { type: "continue" });
  }
  assert.equal(flow.phase, "epilogue");
  flow = flowReducer(flow, { type: "advance" });
  assert.equal(flow.phase, "bridge");
  flow = flowReducer(flow, { type: "advance" });
  assert.equal(flow.phase, "ending");
  assert.deepEqual(flow.choices, ["B", "B", "B", "B"]);
});

test("stray inputs are ignored: a second choice while reacting, advancing early", () => {
  let flow = flowReducer(INITIAL_FLOW, { type: "choose", choice: "A" });
  assert.equal(flow, INITIAL_FLOW, "no choosing in the prologue");
  flow = flowReducer(intoChoosing(INITIAL_FLOW), { type: "choose", choice: "A" });
  const again = flowReducer(flow, { type: "choose", choice: "B" });
  assert.deepEqual(again.choices, ["A"]);
  assert.equal(flowReducer(flow, { type: "advance" }), flow);
});

test("restart goes back to the prologue with no choices", () => {
  const flow = flowReducer(intoChoosing(INITIAL_FLOW), { type: "choose", choice: "A" });
  assert.deepEqual(flowReducer(flow, { type: "restart" }), INITIAL_FLOW);
});

test("a title lets nothing through except its own end: no choosing, no continuing", () => {
  const title = flowReducer(INITIAL_FLOW, { type: "continue" });
  assert.equal(title.phase, "title");
  assert.equal(flowReducer(title, { type: "choose", choice: "A" }), title);
  assert.equal(flowReducer(title, { type: "continue" }), title);
  assert.equal(flowReducer(title, { type: "advance" }).phase, "choosing");
});

test("a second advance (timer plus Skip) does nothing once the title is over", () => {
  const choosing = intoChoosing(INITIAL_FLOW);
  assert.equal(flowReducer(choosing, { type: "advance" }), choosing);
});

test("every season gets exactly one title, and restart works from a title", () => {
  let flow: Flow = INITIAL_FLOW;
  let titles = 0;
  flow = flowReducer(flow, { type: "continue" });
  for (let season = 0; season < 4; season++) {
    if (flow.phase === "title") titles++;
    flow = flowReducer(flowReducer(flow, { type: "advance" }), { type: "choose", choice: season % 2 ? "A" : "B" });
    flow = flowReducer(flow, { type: "continue" });
  }
  assert.equal(titles, 4);
  assert.equal(flow.phase, "epilogue");
  const midTitle = flowReducer(intoChoosing(INITIAL_FLOW), { type: "choose", choice: "B" });
  assert.deepEqual(flowReducer(flowReducer(midTitle, { type: "continue" }), { type: "restart" }), INITIAL_FLOW);
});
