export type MaildoModalType = 'maildo' | 'maildo-tel' | 'maildo-sms';
export type MaildoInstallationType = 'classic' | 'less-spam';

export type MaildoType = {
  type?: MaildoModalType;
  installation?: MaildoInstallationType;
};

export type MaildoAction =
  | 'gmail'
  | 'outlook'
  | 'yahoo'
  | 'telegram'
  | 'whatsapp'
  | 'skype'
  | 'copy'
  | 'default'
  | 'sms'
  | 'custom';

export type MaildoActions = {
  [action in MaildoAction]?: boolean;
};

export type MaildoDetail = 'cc' | 'bcc' | 'subject' | 'body' | 'msg';

export type MaildoDetails = {
  [detail in MaildoDetail]?: boolean;
};

export type MaildoThemeMode = boolean | 'auto';

export type MaildoListenerOptions = {
  capture?: boolean;
  once?: boolean;
  passive?: boolean;
};

export type MaildoConfig = {
  mailto?: boolean;
  tel?: boolean;
  sms?: boolean;
  desktop?: boolean;
  mobile?: boolean;
  actions?: MaildoActions;
  details?: MaildoDetails;
  dark?: MaildoThemeMode;
  lang?: string;
  validateEmail?: boolean;
  validateTel?: boolean;
  office365?: boolean;
  showFooter?: boolean;
  initEvent?: string;
  listenerOptions?: MaildoListenerOptions | boolean;
  loadCSS?: boolean;
};

export type MaildoTranslation = {
  open_in_?: string;
  cc_?: string;
  bcc_?: string;
  subject_?: string;
  body_?: string;
  gmail?: string;
  outlook?: string;
  yahoo?: string;
  telegram?: string;
  whatsapp?: string;
  skype?: string;
  call?: string;
  text?: string;
  open?: string;
  _default?: string;
  _as_default?: string;
  copy?: string;
  copied?: string;
};

export type MaildoTranslations = {
  [language: string]: MaildoTranslation;
};

export function getMaildoTypeByElement(element: EventTarget | HTMLElement | null): MaildoType | null;
export function maildoClickListener(event: Event): boolean;
export function maildoCheckRender(event: Event): boolean;
export function maildoPreRender(elementOrUrl: HTMLElement | string, explicitType?: MaildoType | null): boolean;
export function maildoDirectRender(directUrl: string): boolean;
export function maildoRender(): boolean;
export function maildoClose(): void;
export function maildoIsShowing(): boolean;
export function maildoValidateEmail(email: string): boolean;
export function maildoValidateTel(tel: string): boolean;
export function destroyMaildo(): void;
export function maildo(maildoConfig?: MaildoConfig): boolean;
export const start: typeof maildo;

// Legacy mailgo compatibility exports
export type MailgoConfig = MaildoConfig;
export type MailgoAction = MaildoAction;
export type MailgoDetail = MaildoDetail;
export type MailgoType = MaildoType;
export const mailgo: typeof maildo;
export const getMailgoTypeByElement: typeof getMaildoTypeByElement;
export const mailgoClickListener: typeof maildoClickListener;
export const mailgoCheckRender: typeof maildoClickListener;
export const mailgoPreRender: typeof maildoPreRender;
export const mailgoDirectRender: typeof maildoDirectRender;
export const mailgoRender: typeof maildoRender;
export const mailgoValidateEmail: typeof maildoValidateEmail;

export default maildo;

declare global {
  interface Window {
    maildoConfig?: MaildoConfig;
    mailgoConfig?: MaildoConfig;
    maildo?: typeof maildo;
    getMaildoTypeByElement?: typeof getMaildoTypeByElement;
    maildoClickListener?: typeof maildoClickListener;
    maildoCheckRender?: typeof maildoClickListener;
    maildoPreRender?: typeof maildoPreRender;
    maildoDirectRender?: typeof maildoDirectRender;
    maildoRender?: typeof maildoRender;
    maildoClose?: typeof maildoClose;
    maildoValidateEmail?: typeof maildoValidateEmail;
    maildoValidateTel?: typeof maildoValidateTel;
    destroyMaildo?: typeof destroyMaildo;
    mailgo?: typeof maildo;
    getMailgoTypeByElement?: typeof getMaildoTypeByElement;
    mailgoClickListener?: typeof maildoClickListener;
    mailgoCheckRender?: typeof maildoClickListener;
    mailgoPreRender?: typeof maildoPreRender;
    mailgoDirectRender?: typeof maildoDirectRender;
    mailgoRender?: typeof maildoRender;
    mailgoValidateEmail?: typeof maildoValidateEmail;
  }
}
