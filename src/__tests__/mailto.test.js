import { queryAllByRole } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import maildo from '../index.js';

function addLink(attrs, text = 'Email') {
  const a = document.createElement('a');
  for (const [key, value] of Object.entries(attrs)) {
    a.setAttribute(key, value);
  }
  a.textContent = text;
  document.body.appendChild(a);
  return a;
}

describe('mailto modal', () => {
  it('renders modal for classic mailto: link with all actions and footer', async () => {
    const user = userEvent.setup();
    maildo();

    const link = addLink({ href: 'mailto:info@example.com' });
    await user.click(link);

    const dialog = document.getElementById('maildo');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveTextContent('info@example.com');
    expect(dialog.querySelector('.maildo-details')).toBeNull();

    const links = queryAllByRole(dialog, 'link');
    expect(links).toHaveLength(6); // Gmail, Outlook, Yahoo, Default, Copy, Footer
    expect(links[0]).toHaveTextContent('open in Gmail');
    expect(links[1]).toHaveTextContent('open in Outlook');
    expect(links[2]).toHaveTextContent('open in Yahoo Mail');
    expect(links[3]).toHaveTextContent('open default');
    expect(links[4]).toHaveTextContent('copy');
    expect(links[5]).toHaveAttribute('href', 'https://github.com/salemaziel/maildo');
  });

  it('supports maildo:, legacy mailgo:, and case-insensitive MAILTO: schemes', async () => {
    const user = userEvent.setup();
    maildo();

    for (const href of ['MAILTO:a@example.com', 'maildo:b@example.com', 'mailgo:c@example.com']) {
      const link = addLink({ href });
      await user.click(link);
      const dialog = document.getElementById('maildo');
      expect(dialog).toBeInTheDocument();
      const defaultLink = dialog.querySelector('a[href^="mailto:"]');
      expect(defaultLink).toBeInTheDocument();
      await user.keyboard('{Escape}');
    }
  });

  it('splits multi-recipient addresses, validates emails, and strips invalid cc/bcc', async () => {
    const user = userEvent.setup();
    maildo();

    const validLink = addLink({
      href: 'mailto:one@example.com,two@example.com?cc=not-an-email&bcc=valid@example.com',
    });
    await user.click(validLink);

    const dialog = document.getElementById('maildo');
    expect(dialog.querySelector('#maildo-title')).toHaveTextContent('one@example.com');
    expect(dialog.querySelector('#maildo-title')).toHaveTextContent('two@example.com');
    expect(dialog).not.toHaveTextContent('not-an-email');
    expect(dialog).toHaveTextContent('valid@example.com');

    // Invalid cc must also be stripped from default mailto: href and Gmail URL
    const defaultHref = dialog.querySelector('a[href^="mailto:"]').getAttribute('href');
    expect(defaultHref).not.toContain('not-an-email');
    expect(defaultHref).toContain('bcc=valid%40example.com');

    await user.click(dialog.querySelector('a[href="#gmail"]'));
    expect(window.open).toHaveBeenCalledWith(
      expect.not.stringContaining('not-an-email'),
      '_blank',
      'noopener,noreferrer'
    );

    const invalidLink = addLink({ href: 'mailto:invalid-address' });
    const clickEvent = new MouseEvent('click', { bubbles: true, cancelable: true });
    invalidLink.dispatchEvent(clickEvent);
    expect(document.getElementById('maildo')).toBeNull();
    expect(clickEvent.defaultPrevented).toBe(false);
  });

  it('preserves literal + in RFC 6068 mailto queries, matches field names case-insensitively, and accepts ?to=', async () => {
    const user = userEvent.setup();
    maildo();

    const link = addLink({
      href: 'mailto:?to=query@example.com&Subject=1+1%3D2&BODY=A+B%20C&CC=cc@example.com',
    });
    await user.click(link);

    const dialog = document.getElementById('maildo');
    expect(dialog).toBeInTheDocument();
    expect(dialog.querySelector('#maildo-title')).toHaveTextContent('query@example.com');
    expect(dialog).toHaveTextContent('1+1=2');
    expect(dialog).toHaveTextContent('A+B C');
    expect(dialog).toHaveTextContent('cc@example.com');

    await user.click(dialog.querySelector('a[href="#outlook"]'));
    expect(window.open).toHaveBeenCalledWith(
      expect.stringContaining('subject=1%2B1%3D2'),
      '_blank',
      'noopener,noreferrer'
    );
    expect(window.open).toHaveBeenCalledWith(
      expect.stringContaining('body=A%2BB+C'),
      '_blank',
      'noopener,noreferrer'
    );
  });

  it('supports less-spam attributes with #maildo, .maildo, #mailgo, and .mailgo', async () => {
    const user = userEvent.setup();
    maildo();

    const link = addLink({
      href: '#mailgo',
      'data-address': 'hello',
      'data-domain': 'example.com',
      'data-cc-address': 'team',
      'data-cc-domain': 'example.com',
      'data-bcc-address': 'archive',
      'data-bcc-domain': 'example.com',
      'data-subject': 'Hello World',
      'data-body': 'Body text here',
    });
    await user.click(link);

    const dialog = document.getElementById('maildo');
    expect(dialog).toHaveTextContent('hello@example.com');
    expect(dialog).toHaveTextContent('team@example.com');
    expect(dialog).toHaveTextContent('archive@example.com');
    expect(dialog).toHaveTextContent('Hello World');
    expect(dialog).toHaveTextContent('Body text here');

    // Verify Gmail URL encodes spaces as %20
    await user.click(dialog.querySelector('a[href="#gmail"]'));
    expect(window.open).toHaveBeenCalledWith(
      expect.stringContaining('Hello%2520World'),
      '_blank',
      'noopener,noreferrer'
    );
  });

  it('renders truncated custom action with full title tooltip, avoids double-encoding, and blocks unsafe schemes', async () => {
    const user = userEvent.setup();
    maildo();

    const fullLabel = 'Schedule a meeting with our sales team';
    const link = addLink({
      href: 'mailto:sales@example.com',
      'data-custom-action-text': fullLabel,
      'data-custom-action-url': 'https://cal.example.com/sales?q=a%20b',
    });
    await user.click(link);

    const customBtn = document.querySelector('a[href="#custom-action"]');
    expect(customBtn).toBeInTheDocument();
    expect(customBtn).toHaveAttribute('title', fullLabel);
    expect(customBtn.textContent.trim().length).toBeLessThanOrEqual(22);
    expect(customBtn.textContent.trim().endsWith('...')).toBe(true);

    await user.click(customBtn);
    expect(window.open).toHaveBeenCalledWith(
      'https://cal.example.com/sales?q=a%20b',
      '_blank',
      'noopener,noreferrer'
    );

    // Unsafe javascript: and data: URLs must be rejected
    for (const unsafeUrl of ['javascript:alert(1)', 'JAVASCRIPT:alert(1)', 'data:text/html,<script>1</script>']) {
      window.open.mockClear();
      const unsafeLink = addLink({
        href: 'mailto:safe@example.com',
        'data-custom-action-text': 'Unsafe Action',
        'data-custom-action-url': unsafeUrl,
      });
      await user.click(unsafeLink);
      expect(document.querySelector('a[href="#custom-action"]')).toBeNull();
      expect(window.open).not.toHaveBeenCalled();
      await user.keyboard('{Escape}');
    }
  });

  it('skips links with .no-maildo or legacy .no-mailgo class', async () => {
    const user = userEvent.setup();
    maildo();

    for (const cls of ['no-maildo', 'no-mailgo']) {
      const link = addLink({ href: 'mailto:skip@example.com', class: cls });
      link.addEventListener('click', (e) => e.preventDefault());
      await user.click(link);
      expect(document.getElementById('maildo')).toBeNull();
    }
  });

  it('copies email to clipboard and displays copied state', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    maildo();
    const link = addLink({ href: 'mailto:copyme@example.com' });
    await user.click(link);

    const copyBtn = document.querySelector('a[href="#copy"]');
    await user.click(copyBtn);

    expect(writeText).toHaveBeenCalledWith('copyme@example.com');
    expect(copyBtn).toHaveTextContent('copied');
  });
});
