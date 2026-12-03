// write.html: write a new post. You need to be logged in.

import { createPost } from '../api.js';
import { onSubmit } from '../forms.js';
import { loadSession } from '../session.js';

const form = document.querySelector('#write-form');
const body = document.querySelector('#body');
const counter = document.querySelector('#body-count');
const title = document.querySelector('#title');
const titleCount = document.querySelector('#title-count');
const labelHint = document.querySelector('#label-hint');

const labelDescriptions = {
  rant: 'Letting it out',
  poetry: 'Verse, free or otherwise',
  mess: 'Half-thoughts and doodles in words',
  music: "What's on repeat, and why",
  fixit: 'Something on campus that needs fixing',
};

let submitting = false;

function updateBodyCount() {
  counter.textContent = `${body.value.length} / 5000`;
  counter.classList.toggle('is-near-limit', body.value.length > 4500);
}

function updateTitleCount() {
  titleCount.textContent = `${title.value.length} / 120`;
}

function updateLabelHint() {
  const selected = form.querySelector('input[name="label"]:checked');
  labelHint.textContent = selected ? labelDescriptions[selected.value] : '';
}

// Show how much of the 5000-character limit is used, so nobody loses a long post.
body.addEventListener('input', updateBodyCount);
title.addEventListener('input', updateTitleCount);
for (const radio of form.querySelectorAll('input[name="label"]')) {
  radio.addEventListener('change', updateLabelHint);
}

window.addEventListener('beforeunload', (event) => {
  if (submitting || body.value.length === 0) return;
  event.preventDefault();
});

onSubmit(form, async (values) => {
  submitting = true;
  try {
    const { post } = await createPost(values);
    window.location.href = `post.html?id=${post.id}`;
  } catch (error) {
    submitting = false;
    throw error;
  }
});

const user = await loadSession();
if (user) {
  form.hidden = false;
  updateBodyCount();
  updateTitleCount();
  updateLabelHint();
} else {
  window.location.href = 'login.html?next=write.html';
}
