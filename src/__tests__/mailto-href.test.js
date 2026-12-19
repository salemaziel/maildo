import { describe, expect, it } from 'vitest';
import { buildMailtoHref, splitAddressList } from '../core/utils.js';

describe('buildMailtoHref', () => {
  it('percent-encodes reserved characters in addresses but keeps @ and comma separators', () => {
    expect(buildMailtoHref({ to: 'a?b@x.com,c#d@y.com', subject: 'Hi there' })).toBe(
      'mailto:a%3Fb@x.com,c%23d@y.com?subject=Hi%20there'
    );
  });

  it('keeps quoted local parts containing @ or comma intact', () => {
    expect(buildMailtoHref({ to: '"a@b"@x.com' })).toBe('mailto:%22a%40b%22@x.com');
    expect(buildMailtoHref({ to: '"a,b"@x.com,c@y.com' })).toBe('mailto:%22a%2Cb%22@x.com,c@y.com');
  });

  it('does not let a stray or unclosed quote swallow later addresses', () => {
    expect(splitAddressList('a"b@x.com,c@y.com')).toEqual(['a"b@x.com', 'c@y.com']);
    expect(splitAddressList('"abc@x.com, d@y.com')).toEqual(['"abc@x.com', 'd@y.com']);
    expect(splitAddressList('"Jane, Doe" <j@x.com>,k@y.com')).toEqual(['"Jane, Doe" <j@x.com>', 'k@y.com']);
  });

  it('drops empty entries from a trailing comma', () => {
    expect(buildMailtoHref({ to: 'a@x.com,' })).toBe('mailto:a@x.com');
  });

  it('leaves ordinary addresses unchanged', () => {
    expect(buildMailtoHref({ to: 'one@example.com,two@example.com' })).toBe(
      'mailto:one@example.com,two@example.com'
    );
  });
});
