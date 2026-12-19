import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import maildo from '../index.js';

function addLink(attrs, text = 'Call') {
  const a = document.createElement('a');
  for (const [key, value] of Object.entries(attrs)) {
    a.setAttribute(key, value);
  }
  a.textContent = text;
  document.body.appendChild(a);
  return a;
}

describe('tel, callto, and sms modals', () => {
  it('renders tel modal for valid phone number and rejects invalid phone numbers', async () => {
    const user = userEvent.setup();
    maildo();

    const validLink = addLink({ href: 'tel:+39 123-456-78' });
    await user.click(validLink);

    const dialog = document.getElementById('maildo-tel');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveTextContent('+39 123-456-78');
    // Telegram hidden unless data-telegram is provided
    expect(dialog.querySelector('a[href="#telegram"]')).toBeNull();
    expect(dialog.querySelector('a[href="#whatsapp"]')).toBeInTheDocument();
    expect(dialog.querySelector('a[href="#skype"]')).toBeInTheDocument();
    await user.keyboard('{Escape}');

    const invalidLink = addLink({ href: 'tel:+1-555-0100;ext=22' });
    const clickEvent = new MouseEvent('click', { bubbles: true, cancelable: true });
    invalidLink.dispatchEvent(clickEvent);
    expect(document.getElementById('maildo-tel')).toBeNull();
    expect(clickEvent.defaultPrevented).toBe(false);
  });

  it('shows Telegram only with data-telegram and uses data-skype for Skype', async () => {
    const user = userEvent.setup();
    maildo();

    const link = addLink({
      href: 'callto:+1 (555) 123-4567',
      'data-telegram': '@salem_tg',
      'data-skype': 'salem.skype',
    });
    await user.click(link);

    const tgBtn = document.querySelector('a[href="#telegram"]');
    expect(tgBtn).toBeInTheDocument();
    await user.click(tgBtn);
    expect(window.open).toHaveBeenCalledWith(
      'https://t.me/salem_tg',
      '_blank',
      'noopener,noreferrer'
    );

    await user.click(link);
    const skypeBtn = document.querySelector('a[href="#skype"]');
    await user.click(skypeBtn);
    expect(window.open).toHaveBeenCalledWith(
      'skype:salem.skype',
      '_blank',
      'noopener,noreferrer'
    );
  });

  it('handles sms: links when sms is enabled, shows message, and passes text to WhatsApp', async () => {
    const user = userEvent.setup();
    maildo({ sms: true });

    const link = addLink({ href: 'sms:+001 (555) 222-3333?body=Hello%20there' });
    await user.click(link);

    const dialog = document.getElementById('maildo-sms');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveTextContent('+001 (555) 222-3333');
    expect(dialog).toHaveTextContent('Hello there');

    await user.click(dialog.querySelector('a[href="#whatsapp"]'));
    expect(window.open).toHaveBeenCalledWith(
      'https://wa.me/15552223333?text=Hello%20there',
      '_blank',
      'noopener,noreferrer'
    );

    // Preserves literal + in sms: body (both ?body= and iOS ;body=)
    const plusSms = addLink({ href: 'sms:+15552223333;body=1+1%3D2' });
    await user.click(plusSms);
    expect(document.getElementById('maildo-sms')).toHaveTextContent('1+1=2');
  });

  it('keeps SMS Text button visible when actions.default is false and actions.sms is true', async () => {
    const user = userEvent.setup();
    maildo({ sms: true, actions: { default: false, sms: true } });

    const smsLink = addLink({ href: 'sms:+15552223333?body=Hi' });
    await user.click(smsLink);

    const dialog = document.getElementById('maildo-sms');
    expect(dialog).toBeInTheDocument();
    expect(dialog.querySelector('a[href^="sms:"]')).toBeInTheDocument();
    expect(dialog.querySelector('a[href^="tel:"]')).toBeNull();
  });

  it('supports less-spam data-tel and data-msg attributes', async () => {
    const user = userEvent.setup();
    maildo({ sms: true });

    const telLink = addLink({
      href: '#maildo',
      'data-tel': '+15559990000',
      'data-msg': 'Quick ping',
    });
    await user.click(telLink);

    const dialog = document.getElementById('maildo-tel');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveTextContent('+15559990000');
    expect(dialog).toHaveTextContent('Quick ping');
    await user.keyboard('{Escape}');

    const msgOnlyLink = addLink({
      href: '',
      class: 'maildo',
      'data-msg': 'Broadcast SMS',
    });
    await user.click(msgOnlyLink);
    expect(document.getElementById('maildo-sms')).toHaveTextContent('Broadcast SMS');
  });

  it('supports tel keyboard shortcuts (t, w, s, c), backdrop close, and actions.sms toggle', async () => {
    const user = userEvent.setup();
    maildo({ actions: { sms: false } });

    const link = addLink({
      href: 'tel:+15550001111',
      'data-telegram': 'tg_user',
      'data-skype': 'sk_user',
    });

    await user.click(link);
    const dialog = document.getElementById('maildo-tel');
    expect(dialog.querySelector('a[href^="sms:"]')).toBeNull();

    // Backdrop click closes dialog
    await user.click(dialog);
    expect(document.getElementById('maildo-tel')).toBeNull();

    // 't' triggers Telegram
    await user.click(link);
    await user.keyboard('t');
    expect(window.open).toHaveBeenCalledWith(
      'https://t.me/tg_user',
      '_blank',
      'noopener,noreferrer'
    );

    // 'w' triggers WhatsApp
    await user.click(link);
    await user.keyboard('w');
    expect(window.open).toHaveBeenCalledWith(
      'https://wa.me/15550001111',
      '_blank',
      'noopener,noreferrer'
    );

    // 's' triggers Skype
    await user.click(link);
    await user.keyboard('s');
    expect(window.open).toHaveBeenCalledWith(
      'skype:sk_user',
      '_blank',
      'noopener,noreferrer'
    );
  });
});
