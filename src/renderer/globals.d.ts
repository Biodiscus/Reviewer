interface Window {
  reviewerApi: import("../common/reviewerApi").ReviewerApi;
  queryLocalFonts(): Promise<{ family: string }[]>;
}
