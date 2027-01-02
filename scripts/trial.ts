interface Shown {
  readonly address: string;
  readonly caption: string;
  readonly tap: string;
}

export function trial({ address, caption, tap }: Shown): string {
  return `<figure class="trial"><figcaption>${caption}</figcaption><div class="stage"><a href="${address}" data-label="prova"><span>${tap}</span></a></div></figure>\n`;
}
