import { h, clear } from './dom.js';

/**
 * @param {HTMLElement} el - The root element to render into.
 * @param {{readOnly: boolean, status: (null|'saving'|'saved'|'error')}} vm - The view model.
 * @param {{onAddShift: (shift: {date: string, start: string, end: string, notes: string})}} actions - The action handlers.
 */
export function render(el, vm, actions) {
  clear(el);

  // Input fields references
  const dateInput = h('input', {
    type: 'date',
    required: true,
    attrs: { name: 'date', 'aria-label': 'Shift date' }
  });
  const startInput = h('input', {
    type: 'time',
    required: true,
    attrs: { name: 'start', 'aria-label': 'Start time' }
  });
  const endInput = h('input', {
    type: 'time',
    required: true,
    attrs: { name: 'end', 'aria-label': 'End time' }
  });
  const notesInput = h('input', {
    type: 'text',
    attrs: { name: 'notes', placeholder: 'Where / notes', 'aria-label': 'Notes' }
  });

  // Form structure
  const form = h('form', {
    class: 'shift-form',
    on: {
      submit: (e) => {
        e.preventDefault();
        actions.onAddShift({
          date: dateInput.value,
          start: startInput.value,
          end: endInput.value,
          notes: notesInput.value
        });
      }
    }
  },
    // Date field group
    h('div', { class: 'field' },
      h('label', { class: 'field__label' }, 'Date'),
      dateInput
    ),
    // Start field group
    h('div', { class: 'field' },
      h('label', { class: 'field__label' }, 'Start'),
      startInput
    ),
    // End field group
    h('div', { class: 'field' },
      h('label', { class: 'field__label' }, 'End'),
      endInput
    ),
    // Notes field group
    h('div', { class: 'field' },
      h('label', { class: 'field__label' }, 'Notes'),
      notesInput
    ),
    // Submit button
    h('button', {
      type: 'submit',
      class: 'btn btn--primary',
      disabled: vm.readOnly || vm.status === 'saving'
    }, 'Add shift')
  );

  // Status paragraph
  let statusText = '';
  if (vm.status === 'saving') {
    statusText = 'Saving…';
  } else if (vm.status === 'saved') {
    statusText = 'Shift added';
  } else if (vm.status === 'error') {
    statusText = "Couldn't add the shift. Check the banner above.";
  }

  const statusP = h('p', {
    class: 'shift-form__status',
    attrs: { 'aria-live': 'polite' }
  }, statusText);

  // Assemble the final structure
  const content = [
    h('div', { class: 'section-head' }, h('h2', { class: 'section-title' }, 'Add a part-time shift')),
    form,
    statusP
  ];

  el.append(...content);
}
