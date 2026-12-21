import { expect } from '@open-wc/testing';
import { announceToScreenReader, doubleRaf, restoreTriggerAfterClose } from '../src/a11y.js';

describe('a11y utils', () => {
  const originalRaf = window.requestAnimationFrame;
  let frameQueue;

  // Queue rAF callbacks so frames can be flushed one at a time. Real rAF is
  // throttled in background tabs when wtr runs test files concurrently.
  const flushFrame = () => frameQueue.splice(0).forEach((cb) => cb());

  beforeEach(() => {
    frameQueue = [];
    window.requestAnimationFrame = (cb) => frameQueue.push(cb);
  });

  afterEach(() => {
    window.requestAnimationFrame = originalRaf;
  });

  it('doubleRaf runs the callback on the second frame and resolves after it', async () => {
    let called = false;
    let resolved = false;
    doubleRaf(() => {
      called = true;
    }).then(() => {
      resolved = true;
    });

    flushFrame();
    await Promise.resolve();
    expect(called).to.be.false;
    expect(resolved).to.be.false;

    flushFrame();
    expect(called).to.be.true;
    await Promise.resolve();
    expect(resolved).to.be.true;
  });

  it('doubleRaf resolves without a callback', async () => {
    const done = doubleRaf();
    flushFrame();
    flushFrame();
    await done;
  });

  it('announceToScreenReader sets the live region text on the next frame', () => {
    const host = document.createElement('div');
    host.attachShadow({ mode: 'open' }).innerHTML = '<span id="srAnnouncement">old</span>';
    const liveRegion = host.shadowRoot.querySelector('#srAnnouncement');

    announceToScreenReader(host.shadowRoot, 'new');
    expect(liveRegion.textContent).to.equal('');

    flushFrame();
    expect(liveRegion.textContent).to.equal('new');
  });

  it('restoreTriggerAfterClose un-inerts the trigger and focuses the target on the next frame', () => {
    const trigger = document.createElement('button');
    const target = document.createElement('input');
    trigger.inert = true;
    document.body.append(trigger, target);
    const dropdown = { trigger, isPopoverVisible: false };

    restoreTriggerAfterClose(dropdown, target);
    expect(trigger.inert).to.be.false;

    trigger.focus();
    flushFrame();
    expect(document.activeElement).to.equal(target);

    trigger.remove();
    target.remove();
  });
});
