# Task 7: src/ui/banner.js

Exports `bannerMessage(reason)` and `render(el, vm)` where `vm = {reason}`; `reason` is `null | 'unavailable' | 'missing' | 'error'`.

- `bannerMessage('unavailable')` → `"Can't reach your Google Sheet. Showing the last data loaded, read-only."`
- `bannerMessage('missing')` → `'This task changed, refresh to see the new plan.'`
- `bannerMessage('error')` → `"Couldn't save to your Google Sheet. Nothing was changed; try again."`
- anything else → `''`.

`render`: `clear(el)`. If there is no message: `el.hidden = true` and stop. Otherwise `el.hidden = false`, `el.setAttribute('role', 'alert')`, and append `span.banner__icon` (text `'!'`, `attrs: {'aria-hidden': 'true'}`) and `span.banner__text` with the message.
