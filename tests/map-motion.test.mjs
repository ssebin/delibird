import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PixelOfficeMap} from '../dist/map/pixel-map.js';

test('shared map blends straight movement and snaps at turns, handoffs, or long gaps', () => {
  const map = Object.assign(Object.create(PixelOfficeMap.prototype), {
    ready: true,
    positions: {},
    roomLabels: [],
    nameLabels: {you: {el: {querySelector: () => ({}), classList: {toggle() {}}}}},
    robotLabel: {classList: {toggle() {}}},
    placeLabels() {},
    paint() {},
    queueRobotFrame() {}
  });
  function update(time, x, y, heading, mode = 'moving', awaitingConfirmation = false) {
    map.update({time, robot: {x,y,heading,mode}, queue: [], completed: [], awaitingConfirmation}, 'baseline', {smooth: true});
  }
  update(0, 10, 10, 'right');
  update(0.1, 12, 10, 'right');
  const {start, duration} = map.robotMotion;
  assert.deepEqual(map.getRobotPosition(start + duration/2), {x: 11, y: 10});
  assert.equal(map.getRobotPosition(start + duration + 1).x, 12);

  update(0.2, 12, 12, 'down');
  assert.equal(map.robotMotion, null);
  update(0.3, 12, 14, 'down', 'handoff');
  assert.equal(map.robotMotion, null);
  assert.equal(map.robotLabel.textContent, 'Handing over item');
  update(0.4, 12, 14, 'down', 'collecting');
  assert.equal(map.robotLabel.textContent, 'Picking up item');
  update(0.5, 12, 14, 'down', 'handoff', true);
  assert.equal(map.robotLabel.textContent, 'Waiting for pickup');
  update(0.6, 12, 14, 'down');
  update(2, 12, 46, 'down');
  assert.equal(map.robotMotion, null);
});
