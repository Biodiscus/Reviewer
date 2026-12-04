export interface MarkedHtmlToken {
  text: string;
}

export interface MarkedOptions {
  breaks?: boolean;
  renderer?: { html: (token: MarkedHtmlToken) => string };
}

export class Marked {
  constructor(options: MarkedOptions);
  parse(markdown: string, options: { async: false }): string;
}
