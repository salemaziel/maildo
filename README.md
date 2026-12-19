# maildo

Modern `mailto:`, `tel:`, `callto:`, and `sms:` link modals built with [Svelte 5](https://svelte.dev/)—a maintained, feature-complete successor to the deprecated [mailgo](https://github.com/manzinello/mailgo).

## Features

- **Email modals (`mailto:`, `maildo:`, `mailgo:`)**: Gmail, Outlook (`outlook.live.com` or Office 365), Yahoo Mail, system default, copy to clipboard, and per-link custom actions.
- **Phone & SMS modals (`tel:`, `callto:`, `sms:`)**: Telegram (`data-telegram`), WhatsApp (with automatic message forwarding), Skype (`data-skype` or number), call/text as default, and copy to clipboard.
- **Less-spam attributes**: Obfuscate email addresses, phone numbers, and messages via `data-*` attributes.
- **SPA / dynamic DOM support**: Uses delegated event listeners with `composedPath()`, so dynamically inserted links and nested child elements work automatically.
- **Full configuration & programmatic API**: Configure via `maildo(config)` or `window.maildoConfig`, or trigger modals directly with `maildoDirectRender(url)`.
- **Accessibility & keyboard shortcuts**: `Escape` to close, `Tab` / `Shift+Tab` focus trapping, focus restoration, and single-key shortcuts (`g`, `o`, `y`, `t`, `w`, `s`, `c`, `a`, `Enter`/`Space`).
- **18 languages built in**: Auto-detects `<html lang="...">` or `config.lang` with English fallback.
- **Themes**: Automatic OS light/dark mode (`dark: 'auto'`), forced light/dark (`dark: true | false`), per-link `class="dark"`, `loadCSS: false`, and an optional neumorphism stylesheet.
- **Drop-in `mailgo` migration**: Recognizes legacy `.mailgo`, `.no-mailgo`, `#mailgo`, `mailgo:`, `window.mailgoConfig`, and `window.mailgo*` helpers out of the box.

## Installation

### npm / pnpm / yarn (ESM or CJS)

```bash
npm install @salemaziel/maildo
```

```js
import maildo from '@salemaziel/maildo';

maildo();
```

You can also pass configuration options:

```js
import maildo from '@salemaziel/maildo';

maildo({
  dark: 'auto', // 'auto' | true | false
  sms: true,
  office365: true,
  showFooter: true,
});
```

To use the optional neumorphism theme with ESM/CJS, import the theme stylesheet and set `loadCSS: false` so the default stylesheet isn't injected over it:

```js
import '@salemaziel/maildo/neumorphism.css';
import maildo from '@salemaziel/maildo';

maildo({ loadCSS: false });
```

Legacy auto-init imports from v1.x remain supported:

```js
import '@salemaziel/maildo/dist/index.css';
import '@salemaziel/maildo/dist/index';
```

### Drop-in `<script>` (CDN / no bundler)

```html
<script>
  window.maildoConfig = {
    sms: true,
    office365: false,
  };
</script>
<script src="dist/maildo.min.js"></script>
```

Additional prebuilt script & CSS bundles in `dist/`:

- `dist/maildo.min.js` — auto-initializes on `DOMContentLoaded` and injects default styles.
- `dist/maildo.dark.min.js` — same, with `dark: true` enabled by default.
- `dist/maildo.nocss.min.js` — same, without embedded CSS (pair with your own CSS or `dist/maildo.neumorphism.min.css`).
- `dist/maildo.css` / `dist/maildo.min.css` — standalone default stylesheet.
- `dist/maildo.neumorphism.css` / `dist/maildo.neumorphism.min.css` — optional neumorphism theme.

## Usage

### Standard links

All `mailto:`, `maildo:`, `tel:`, and `callto:` links are intercepted automatically (and `sms:` links when `sms: true`). Add `.no-maildo` (or `.no-mailgo`) to opt out, or `.dark` for per-link dark mode:

```html
<a href="mailto:hello@example.com?subject=Hi&body=Hello">Email Me</a>
<a href="mailto:a@example.com,b@example.com">Email Team</a>
<a href="tel:+1(555)555-5555" data-telegram="username" data-skype="skype_user">Call Me</a>
<a href="sms:+15555555555?body=Hello">Text Me</a>

<!-- Per-link dark mode -->
<a class="dark" href="mailto:hello@example.com">Email Me (dark modal)</a>

<!-- Exclude from maildo -->
<a class="no-maildo" href="mailto:hello@example.com">Use browser default</a>
```

### Less-spam data attributes

Use `href="#maildo"` or `class="maildo"` (legacy `#mailgo` and `.mailgo` also work):

```html
<a
  href="#maildo"
  data-address="hello"
  data-domain="example.com"
  data-cc-address="team"
  data-cc-domain="example.com"
  data-subject="Hello"
  data-body="Message body"
>
  Email Me
</a>

<a href="#maildo" data-tel="+15555555555" data-msg="Quick note" data-telegram="username">
  Contact Me
</a>
```

| Attribute | Applies to | Description |
| --- | --- | --- |
| `data-address` / `data-domain` | Mail | Recipient email (`address@domain`) |
| `data-cc-address` / `data-cc-domain` | Mail | CC email address |
| `data-bcc-address` / `data-bcc-domain` | Mail | BCC email address |
| `data-subject` | Mail | Email subject |
| `data-body` | Mail | Email body |
| `data-custom-action-text` | Mail | Label for an extra action link (truncated to 20 chars with full tooltip) |
| `data-custom-action-url` | Mail | URL opened by the custom action link |
| `data-tel` | Tel / SMS | Phone number |
| `data-msg` | Tel / SMS | Message body (displayed in modal & forwarded to WhatsApp/SMS) |
| `data-telegram` | Tel / SMS | Telegram username (shows Telegram action only when present) |
| `data-skype` | Tel / SMS | Skype username (overrides phone number for Skype action) |

## Configuration

Pass options to `maildo(config)` or define `window.maildoConfig` (legacy `window.mailgoConfig` is also read as a fallback):

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `mailto` | `boolean` | `true` | Enable modal for `mailto:` / `maildo:` links |
| `tel` | `boolean` | `true` | Enable modal for `tel:` / `callto:` links |
| `sms` | `boolean` | `false` | Enable modal for `sms:` links |
| `desktop` | `boolean` | `true` | Enable on desktop user agents |
| `mobile` | `boolean` | `true` | Enable on mobile user agents |
| `actions` | `object` | all `true` | Toggle `gmail`, `outlook`, `yahoo`, `telegram`, `whatsapp`, `skype`, `default`, `sms`, `copy`, `custom` |
| `details` | `object` | all `true` | Toggle `cc`, `bcc`, `subject`, `body`, `msg` |
| `dark` | `'auto' \| boolean` | `'auto'` | `'auto'` follows OS preference; `true`/`false` forces dark or light |
| `lang` | `string` | auto (`<html lang>` -> `'en'`) | Force a specific language code |
| `validateEmail` | `boolean` | `true` | Validate email addresses before opening modal |
| `validateTel` | `boolean` | `true` | Validate phone numbers before opening modal |
| `office365` | `boolean` | `false` | Open Outlook via `outlook.office365.com` instead of `outlook.live.com` |
| `showFooter` | `boolean` | `true` | Show the `maildo` footer link |
| `initEvent` | `string` | `undefined` | DOM event name on which to initialize (e.g. `'DOMContentLoaded'`) |
| `listenerOptions` | `object \| boolean` | `undefined` | Options passed to `addEventListener` for `initEvent` |
| `loadCSS` | `boolean` | `true` | Auto-inject bundled CSS into `<head>` |

## Programmatic API

All functions are exported from the package and exposed on `window`:

- `maildo(config?)` / `start(config?)` — initialize or reconfigure maildo
- `maildoDirectRender(url)` — open a modal directly from a `mailto:`, `tel:`, `callto:`, or `sms:` URL
- `maildoClose()` — close the open modal and restore focus
- `maildoValidateEmail(email)` / `maildoValidateTel(tel)` — validate an email or phone string
- `getMaildoTypeByElement(element)` — inspect how maildo classifies an anchor element
- `maildoClickListener(event)`, `maildoPreRender(elOrUrl)`, `maildoRender()` — low-level hooks
- `destroyMaildo()` — unmount modal container, styles, and listeners

## Keyboard Shortcuts

- `Escape` — close modal and restore focus
- `Tab` / `Shift+Tab` — cycle focus inside modal
- `Enter` / `Space` (when dialog container is focused) — open default client
- Mail modal: `g` (Gmail), `o` (Outlook), `y` (Yahoo), `c` (Copy), `a` (Custom action)
- Tel / SMS modal: `t` (Telegram), `w` (WhatsApp), `s` (Skype), `c` (Copy)

## Languages

Supported ISO codes: `en`, `it`, `es`, `de`, `fr`, `pt`, `nl`, `ru`, `sv`, `no`, `dk`/`da`, `is`, `zh`, `ja`, `cs`, `sq`, `si`, `pl`.

## Development

```bash
pnpm install
pnpm run dev     # start local playground at http://localhost:5173
pnpm test        # run Vitest suite
pnpm run build   # build ESM, CJS, CDN bundles, and CSS themes into dist/
```

## License & Attribution

Licensed under [GPL-3.0](LICENSE). Forked from [Sammy-T/maildo](https://github.com/Sammy-T/maildo) (original work by Sammy-T) and inspired by [manzinello/mailgo](https://github.com/manzinello/mailgo) (by Matteo Manzinello).
