// write.html: create a new post or edit an existing one.

import { createPost, getPost, updatePost } from '../api.js';
import { getUrlParam, onSubmit, showMessage } from '../forms.js';
import { loadSession } from '../session.js';

const form = document.querySelector('#write-form');
const body = document.querySelector('#body');
const title = document.querySelector('#title');
const counter = document.querySelector('#body-count');
const heading = document.querySelector('.page-heading h1');
const submitButton = form.querySelector('button[type="submit"]');
const cancelLink = form.querySelector('a[href="feed.html"]');

const editId = getUrlParam('edit');

// Show how much of the 5000-character limit is used.
body.addEventListener('input', () => {
  counter.textContent = `${body.value.length} / 5000`;
});

onSubmit(form, async (values) => {
  if (editId) {
    const { post } = await updatePost(editId, values);
    window.location.href = `post.html?id=${post.id}`;
  } else {
    const { post } = await createPost(values);
    window.location.href = `post.html?id=${post.id}`;
  }
});

const user = await loadSession();

if (!user) {
  window.location.href = 'login.html?next=write.html';
} else if (editId) {
  try {
    const { post } = await getPost(editId);

    if (post.author.handle !== user.handle) {
      form.hidden = false;
      showMessage(form, 'You can only edit your own posts.');
      submitButton.disabled = true;
    } else {
      heading.textContent = 'Edit your post';
      document.title = 'Edit post - Chalk';
      submitButton.textContent = 'Save changes';
      cancelLink.href = `post.html?id=${post.id}`;

      const labelInput = form.querySelector(
        `input[name="label"][value="${post.label}"]`
      );

      if (labelInput) {
        labelInput.checked = true;
      }

      title.value = post.title || '';
      body.value = post.body;
      counter.textContent = `${body.value.length} / 5000`;

      form.hidden = false;
    }
  } catch (error) {
    form.hidden = false;
    showMessage(form, error.message);
    submitButton.disabled = true;
  }
} else {
  form.hidden = false;
}