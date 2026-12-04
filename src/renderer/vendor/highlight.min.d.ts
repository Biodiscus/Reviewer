declare const hljs: {
  getLanguage(languageNameOrAlias: string): object | undefined;
  highlight(code: string, options: { language: string; ignoreIllegals: boolean }): { value: string };
};

export default hljs;
