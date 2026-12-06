// Keyboard and mouse input: WASD or arrows thrust the ship, holding the mouse thrusts
// toward the cursor, Enter/Space/click confirms, P or Escape pauses.
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Enter: ACTION_CONFIRM, Space: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE, Escape: ACTION_PAUSE,
};

export function createInput(canvas) {
  const held = new Set();
  const state = {
    up: false, down: false, left: false, right: false,
    mouseX: 0, mouseY: 0, mouseDown: false,
    confirm: false, pause: false,
  };

  function refresh() {
    state.up = held.has('up');
    state.down = held.has('down');
    state.left = held.has('left');
    state.right = held.has('right');
  }

  window.addEventListener('keydown', (event) => {
    const action = KEYMAP[event.code];
    if (action === undefined) return;
    event.preventDefault();
    if (action === ACTION_CONFIRM) state.confirm = true;
    else if (action === ACTION_PAUSE) state.pause = true;
    else held.add(action);
    refresh();
  });
  window.addEventListener('keyup', (event) => {
    const action = KEYMAP[event.code];
    if (action !== undefined && action !== ACTION_CONFIRM && action !== ACTION_PAUSE) {
      held.delete(action);
      refresh();
    }
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    state.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    state.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (event) => {
    event.preventDefault();
    state.mouseDown = true;
    state.confirm = true;
  });
  window.addEventListener('mouseup', () => {
    state.mouseDown = false;
  });
  return state;
}

/** Clear the one-shot actions after the frame has read them. */
export function consumeActions(input) {
  input.confirm = false;
  input.pause = false;
}
