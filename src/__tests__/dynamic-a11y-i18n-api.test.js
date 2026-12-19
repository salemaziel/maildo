import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import maildo, {
  maildoDirectRender,
  maildoValidateEmail,
  maildoValidateTel,
  mailgoDirectRender,
  mailgoValidateEmail,
} from '../index.js';

describe('dynamic DOM, accessibility, i18n, and programmatic API', () => {
  it('intercepts dynamically added links and clicks on nested child elements', async () => {
    const user = userEvent.setup();
    maildo();

    // Append link AFTER maildo() has already initialized
    const link = document.createElement('a');
    link.href = 'mailto:spa@example.com';
    const span = document.createElement('span');
    span.textContent = 'Dynamic Nested Email';
    link.appendChild(span);
    document.body.appendChild(link);

    await user.click(span);
    expect(document.getElementById('maildo')).toHaveTextContent('spa@example.com');
  });

  it('supports keyboard shortcuts, ignores modifier keys, traps Tab focus, and restores focus on Escape', async () => {
    const user = userEvent.setup();
    maildo({ showFooter: false });

    const link = document.createElement('a');
    link.href = 'mailto:kbd@example.com';
    link.textContent = 'Keyboard Link';
    link.setAttribute('data-custom-action-text', 'Custom');
    link.setAttribute('data-custom-action-url', 'https://example.com/custom');
    document.body.appendChild(link);

    link.focus();
    await user.click(link);

    const dialog = document.getElementById('maildo');
    expect(dialog).toBeInTheDocument();

    // Ctrl+g should NOT trigger Gmail shortcut
    await user.keyboard('{Control>}g{/Control}');
    expect(window.open).not.toHaveBeenCalled();

    // Tabbing from last link wraps back to first link
    const modalLinks = dialog.querySelectorAll('a[href]');
    const first = modalLinks[0];
    const last = modalLinks[modalLinks.length - 1];
    last.focus();
    await user.keyboard('{Tab}');
    expect(document.activeElement).toBe(first);

    // Shift+Tab from first link wraps back to last link
    await user.keyboard('{Shift>}{Tab}{/Shift}');
    expect(document.activeElement).toBe(last);

    // Escape closes modal and restores focus to triggering link
    await user.keyboard('{Escape}');
    expect(document.getElementById('maildo')).toBeNull();
    expect(document.activeElement).toBe(link);

    // Re-open and press 'g' -> opens Gmail
    await user.click(link);
    await user.keyboard('g');
    expect(window.open).toHaveBeenCalledWith(
      expect.stringContaining('https://mail.google.com/mail/'),
      '_blank',
      'noopener,noreferrer'
    );

    // Re-open and press 'a' -> opens Custom action
    await user.click(link);
    await user.keyboard('a');
    expect(window.open).toHaveBeenCalledWith(
      'https://example.com/custom',
      '_blank',
      'noopener,noreferrer'
    );
  });

  it('resolves i18n from config.lang, <html lang> prefix, da alias, and falls back to en', async () => {
    const user = userEvent.setup();
    document.documentElement.lang = 'fr-FR';
    maildo();

    const link = document.createElement('a');
    link.href = 'mailto:bonjour@example.com?subject=Salut';
    document.body.appendChild(link);

    await user.click(link);
    let dialog = document.getElementById('maildo');
    expect(dialog).toHaveTextContent('Ouvrir dans Gmail');
    expect(dialog).toHaveTextContent('sujet');
    expect(dialog).toHaveTextContent('Copier');
    await user.keyboard('{Escape}');

    // Explicit config.lang overrides <html lang>, including 'da' alias for Danish
    maildo({ lang: 'da' });
    await user.click(link);
    dialog = document.getElementById('maildo');
    expect(dialog).toHaveTextContent('åpne i Gmail');
    expect(dialog).toHaveTextContent('kopi');
    await user.keyboard('{Escape}');

    // Unknown language falls back to English
    document.documentElement.lang = 'zz-ZZ';
    maildo({ lang: 'xx' });
    await user.click(link);
    dialog = document.getElementById('maildo');
    expect(dialog).toHaveTextContent('open in Gmail');
  });

  it('supports maildoDirectRender, validators, and window/legacy mailgo aliases', () => {
    expect(maildoValidateEmail('info@example.com')).toBe(true);
    expect(maildoValidateEmail('bad-email')).toBe(false);
    expect(mailgoValidateEmail('info@example.com')).toBe(true);
    expect(window.maildoValidateEmail('info@example.com')).toBe(true);
    expect(window.mailgoValidateEmail('info@example.com')).toBe(true);
    expect(maildoValidateTel('+1 (555) 123-4567')).toBe(true);
    expect(maildoValidateTel('not-a-number')).toBe(false);

    expect(maildoDirectRender('mailto:direct@example.com')).toBe(true);
    expect(document.getElementById('maildo')).toHaveTextContent('direct@example.com');

    expect(maildoDirectRender('mailto:invalid')).toBe(false);
    expect(mailgoDirectRender('tel:+15551234567')).toBe(true);
    expect(document.getElementById('maildo-tel')).toHaveTextContent('+15551234567');

    expect(maildoDirectRender('sms:+15551234567?body=DirectSMS')).toBe(true);
    const smsDialog = document.getElementById('maildo-sms');
    expect(smsDialog).toHaveTextContent('+15551234567');
    expect(smsDialog).toHaveTextContent('DirectSMS');
  });

  it('falls back to document.execCommand("copy") when navigator.clipboard is unavailable', async () => {
    const user = userEvent.setup();
    const originalClipboard = navigator.clipboard;
    Object.defineProperty(navigator, 'clipboard', {
      value: undefined,
      configurable: true,
    });
    const execSpy = vi.fn(() => true);
    document.execCommand = execSpy;

    maildo();
    const link = document.createElement('a');
    link.href = 'mailto:fallback@example.com';
    document.body.appendChild(link);

    await user.click(link);
    const copyBtn = document.querySelector('a[href="#copy"]');
    await user.click(copyBtn);

    expect(execSpy).toHaveBeenCalledWith('copy');
    expect(copyBtn).toHaveTextContent('copied');

    Object.defineProperty(navigator, 'clipboard', {
      value: originalClipboard,
      configurable: true,
    });
  });
});
