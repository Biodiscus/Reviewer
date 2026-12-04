export function joinClasses(...classNames: (string | false | undefined)[]): string | undefined {
  const usedClassNames = classNames.filter(Boolean);
  return usedClassNames.length > 0 ? usedClassNames.join(" ") : undefined;
}
