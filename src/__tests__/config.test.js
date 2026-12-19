import { queryAllByRole } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import maildo, { maildoDirectRender, maildoIsShowing } from '../index.js';

function addLink(attrs, text = 'Link') {
  const a = document.createElement('a');
  for (const [key, value] of Object.entries(attrs)) {
    a.setAttribute(key, value);
  }
  a.textContent = text;
  document.body.appendChild(a);
  return a;
}

describe('configuration', () => {
  it('supports configuration passed to maildo()', async () => {
    const user = userEvent.setup();
    maildo({ details: { subject: false }, showFooter: false });
    const link = addLink({ href: 'mailto:info@example.com?subject=HiddenSubject&body=VisibleBody' });

    await user.click(link);

    const dialog = document.getElementById('maildo');
    expect(dialog).toBeInTheDocument();
    expect(dialog).not.toHaveTextContent('HiddenSubject');
    expect(dialog).toHaveTextContent('VisibleBody');
    expect(dialog.querySelector('footer')).toBeNull();
  });

  it('supports window.maildoConfig and legacy window.mailgoConfig with maildoConfig taking precedence', async () => {
    const user = userEvent.setup();
    window.mailgoConfig = { details: { subject: false }, dark: true };
    window.maildoConfig = { dark: false };

    maildo();
    const link = addLink({ href: 'mailto:info@example.com?subject=NoShow' });
    await user.click(link);

    const dialog = document.getElementById('maildo');
    expect(dialog).not.toHaveTextContent('NoShow');
    expect(document.querySelector('.maildo-root')).toHaveAttribute('data-theme', 'light');
  });

  it('honors mailto, tel, and sms enable toggles', async () => {
    const user = userEvent.setup();
    maildo({ mailto: false, tel: false, sms: true });

    const mailLink = addLink({ href: 'mailto:info@example.com' });
    const telLink = addLink({ href: 'tel:+15551234567' });
    const smsLink = addLink({ href: 'sms:+15551234567?body=Hello' });

    mailLink.addEventListener('click', (e) => e.preventDefault());
    telLink.addEventListener('click', (e) => e.preventDefault());

    await user.click(mailLink);
    expect(document.getElementById('maildo')).toBeNull();

    await user.click(telLink);
    expect(document.getElementById('maildo-tel')).toBeNull();

    await user.click(smsLink);
    expect(document.getElementById('maildo-sms')).toBeInTheDocument();
  });

  it('respects desktop and mobile user-agent gating', async () => {
    const user = userEvent.setup();
    const uaSpy = vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (X11; Linux x86_64)');

    maildo({ desktop: false });
    const link = addLink({ href: 'mailto:info@example.com' });
    link.addEventListener('click', (e) => e.preventDefault());
    await user.click(link);
    expect(document.getElementById('maildo')).toBeNull();

    // Direct render on disabled device must fail cleanly and not leave maildoIsShowing stuck true
    expect(maildoDirectRender('mailto:info@example.com')).toBe(false);
    expect(maildoIsShowing()).toBe(false);

    uaSpy.mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)');
    maildo({ desktop: false, mobile: true });
    await user.click(link);
    expect(document.getElementById('maildo')).toBeInTheDocument();
  });

  it('honors actions.* toggles on mailto modal', async () => {
    const user = userEvent.setup();
    maildo({
      actions: {
        gmail: false,
        yahoo: false,
        default: false,
        copy: false,
      },
      showFooter: false,
    });

    const link = addLink({ href: 'mailto:info@example.com' });
    await user.click(link);

    const dialog = document.getElementById('maildo');
    const links = queryAllByRole(dialog, 'link');
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveTextContent('open in Outlook');
  });

  it('switches Outlook URL when office365 is enabled', async () => {
    const user = userEvent.setup();
    maildo({ office365: true });
    const link = addLink({ href: 'mailto:info@example.com?subject=Hi&body=Test' });
    await user.click(link);

    const outlookBtn = document.querySelector('a[href="#outlook"]');
    await user.click(outlookBtn);

    expect(window.open).toHaveBeenCalledWith(
      expect.stringContaining('https://outlook.office365.com/owa/'),
      '_blank',
      'noopener,noreferrer'
    );
  });

  it('supports dark mode config (auto, true, false) and per-link class="dark"', async () => {
    const user = userEvent.setup();
    maildo({ dark: false });

    const lightLink = addLink({ href: 'mailto:light@example.com' });
    await user.click(lightLink);
    expect(document.querySelector('.maildo-root')).toHaveAttribute('data-theme', 'light');
    await user.keyboard('{Escape}');

    const darkLink = addLink({ href: 'mailto:dark@example.com', class: 'dark' });
    await user.click(darkLink);
    expect(document.querySelector('.maildo-root')).toHaveAttribute('data-theme', 'dark');
  });

  it('injects bundled CSS only when loadCSS is true', () => {
    maildo({ loadCSS: false });
    expect(document.getElementById('maildo-style')).toBeNull();

    maildo({ loadCSS: true });
    expect(document.getElementById('maildo-style')).toBeInTheDocument();
  });

  it('defers initialization when initEvent is set', async () => {
    const user = userEvent.setup();
    maildo({ initEvent: 'custom-ready' });

    const link = addLink({ href: 'mailto:late@example.com' });
    link.addEventListener('click', (e) => e.preventDefault());

    await user.click(link);
    expect(document.getElementById('maildo')).toBeNull();

    document.dispatchEvent(new Event('custom-ready'));
    await user.click(link);
    expect(document.getElementById('maildo')).toBeInTheDocument();
  });
});
