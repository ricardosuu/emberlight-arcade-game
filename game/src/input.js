// Emberlight — keyboard, mouse and pointer state, kept in one place so
// the simulation never reads the DOM directly.

export function createInput(canvas) {
  const input = {
    left: false,
    right: false,
    up: false,
    down: false,
    dashQueued: false,
    confirmQueued: false,
    pauseQueued: false,
    muteQueued: false,
    pointerX: null,
    pointerY: null,
    pointerDown: false,
    pointerActive: false,
  };

  const KEYMAP = {
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    ArrowUp: 'up',
    KeyW: 'up',
    ArrowDown: 'down',
    KeyS: 'down',
  };

  function onKeyDown(event) {
    const dir = KEYMAP[event.code];
    if (dir) {
      input[dir] = true;
      event.preventDefault();
      return;
    }
    if (event.code === 'Space') {
      input.dashQueued = true;
      event.preventDefault();
    } else if (event.code === 'Enter') {
      input.confirmQueued = true;
    } else if (event.code === 'KeyR') {
      input.confirmQueued = true;
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      input.pauseQueued = true;
    } else if (event.code === 'KeyM') {
      input.muteQueued = true;
    }
  }

  function onKeyUp(event) {
    const dir = KEYMAP[event.code];
    if (dir) input[dir] = false;
  }

  function trackPointer(event) {
    const rect = canvas.getBoundingClientRect();
    input.pointerX = event.clientX - rect.left;
    input.pointerY = event.clientY - rect.top;
    input.pointerActive = true;
  }

  function onPointerDown(event) {
    trackPointer(event);
    input.pointerDown = true;
    input.dashQueued = true;
    input.confirmQueued = true;
  }

  function onPointerUp() {
    input.pointerDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointermove', trackPointer);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointerleave', () => {
    input.pointerActive = false;
  });

  // One-shot flags are consumed by the loop once per frame.
  input.consume = function consume() {
    const once = {
      dash: input.dashQueued,
      confirm: input.confirmQueued,
      pause: input.pauseQueued,
      mute: input.muteQueued,
    };
    input.dashQueued = false;
    input.confirmQueued = false;
    input.pauseQueued = false;
    input.muteQueued = false;
    return once;
  };

  input.axis = function axis() {
    return {
      x: (input.right ? 1 : 0) - (input.left ? 1 : 0),
      y: (input.down ? 1 : 0) - (input.up ? 1 : 0),
    };
  };

  return input;
}
