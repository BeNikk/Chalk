// signup.html: create an account, then ask the user to check their email.

import { getProfile, signUp } from '../api.js';
import { onSubmit, showMessage } from '../forms.js';
import { loadSession } from '../session.js';

const form = document.querySelector('#signup-form');
const handleInput = form.querySelector('#handle');
const handleStatus = form.querySelector('#handle-status');
const HANDLE_RULE = /^[a-z0-9_]{3,20}$/;
const CHECK_DELAY_MS = 400;
let checkTimer;

function showHandleStatus(text = '', type = '') {
  handleStatus.textContent = text;
  handleStatus.className = type ? `handle-status handle-status--${type}` : 'handle-status';
}

function currentHandle() {
  return handleInput.value.trim().toLowerCase();
}

async function isHandleTaken(handle) {
  try {
    await getProfile(handle);
    return true;
  } catch (error) {
    if (error.status === 404) return false;
    return null;
  }
}

async function checkHandle(handle) {
  const taken = await isHandleTaken(handle);
  if (handle !== currentHandle()) return;
  if (taken === true) showHandleStatus(`@${handle} is taken`, 'taken');
  if (taken === false) showHandleStatus(`@${handle} is free`, 'free');
}

handleInput.addEventListener('input', () => {
  clearTimeout(checkTimer);
  showHandleStatus();
  const handle = currentHandle();
  if (!HANDLE_RULE.test(handle)) return;
  checkTimer = setTimeout(() => checkHandle(handle), CHECK_DELAY_MS);
});

onSubmit(form, async (values) => {
  const { message } = await signUp(values);
  form.reset();
  clearTimeout(checkTimer);
  showHandleStatus();
  showMessage(form, message, 'success');
});

loadSession();
