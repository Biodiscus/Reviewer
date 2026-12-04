export interface Screen {
  render(): Promise<HTMLElement>;
}

export class ScreenNavigator {
  constructor(private readonly container: HTMLElement) {}

  async show(screen: Screen): Promise<void> {
    this.container.replaceChildren(await screen.render());
  }
}
