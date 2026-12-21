interface GoogleCredentialResponse {
  readonly credential: string;
}

interface GoogleIdConfiguration {
  readonly client_id: string;
  readonly callback: (response: GoogleCredentialResponse) => void;
  readonly auto_select: boolean;
}

interface GoogleButtonOptions {
  readonly theme: 'outline' | 'filled_blue' | 'filled_black';
  readonly size: 'small' | 'medium' | 'large';
  readonly text: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
  readonly shape: 'rectangular' | 'pill' | 'circle' | 'square';
}

interface GoogleId {
  initialize(configuration: GoogleIdConfiguration): void;
  renderButton(parent: HTMLElement, options: GoogleButtonOptions): void;
  disableAutoSelect(): void;
}

declare const google: { readonly accounts: { readonly id: GoogleId } };
