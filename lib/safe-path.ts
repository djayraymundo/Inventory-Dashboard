// Where to go after login. Anything that could leave this site becomes "/".
export function safePath(from: string) {
  // Browsers read a backslash as a slash and drop tabs and line breaks, so "/\host" would mean "//host".
  if (!from.startsWith("/") || /[\\\p{Cc}]/u.test(from)) return "/";
  const base = "http://same.origin";
  if (!URL.canParse(from, base)) return "/";
  const url = new URL(from, base);
  return url.origin === base && !url.pathname.startsWith("//") ? from : "/";
}
