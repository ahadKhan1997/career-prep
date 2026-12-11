# Task 7: src/ui/shiftForm.js

`render(el, vm, actions)` where `vm = {readOnly, status}`; `status` is `null | 'saving' | 'saved' | 'error'`; `actions.onAddShift({date, start, end, notes})`.

Structure (class names exact):
- `div.section-head` → `h2.section-title` `'Add a part-time shift'`.
- `form.shift-form`. Create the four inputs first and keep references:
  - `h('input', {type: 'date', required: true, attrs: {name: 'date', 'aria-label': 'Shift date'}})`
  - `h('input', {type: 'time', required: true, attrs: {name: 'start', 'aria-label': 'Start time'}})`
  - `h('input', {type: 'time', required: true, attrs: {name: 'end', 'aria-label': 'End time'}})`
  - `h('input', {type: 'text', attrs: {name: 'notes', placeholder: 'Where / notes', 'aria-label': 'Notes'}})`
  - wrap each in `label.field` with a `span.field__label` ('Date', 'Start', 'End', 'Notes') before the input.
  - `h('button', {type: 'submit', class: 'btn btn--primary', disabled: vm.readOnly || vm.status === 'saving'}, 'Add shift')`.
  - the form's `on: {submit: (e) => { e.preventDefault(); actions.onAddShift({date: dateInput.value, start: startInput.value, end: endInput.value, notes: notesInput.value}); }}`.
- `p.shift-form__status` with `attrs: {'aria-live': 'polite'}` and text: `'Saving…'` for saving, `'Shift added'` for saved, `"Couldn't add the shift. Check the banner above."` for error, `''` otherwise.
