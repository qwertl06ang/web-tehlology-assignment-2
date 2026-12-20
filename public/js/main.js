document.addEventListener('DOMContentLoaded', () => {
  const deleteForms = document.querySelectorAll('.js-delete-form');
  for (const form of deleteForms) {
    form.removeAttribute('onsubmit');
    form.addEventListener('submit', (event) => {
      if (!window.confirm('Are you sure you want to delete this doctor record?')) {
        event.preventDefault();
      }
    });
  }
});
