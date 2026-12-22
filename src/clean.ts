/** Takes out of an error what somebody typed, and every link and key. */
export const clean = (text: string) =>
  text
    .split("\n")
    // Convex repeats the names and messages that it did not like
    .filter((line) => !/^\s*(Value|Object|Path):/.test(line))
    .join("\n")
    .replace(/(\w+:\/\/[^\s?#"']*)[?#][^\s"']*/g, "$1")
    .replace(/[?&]crew=\w+/g, "")
    .replace(/\S+@\S+\.\S+/g, "[email]")
    // One word in quotes is mostly the name of a thing in the code
    .replace(/(["`])[^"`]*\s[^"`]*\1/g, "[text]")
    .replace(/[\w-]{25,}/g, "[key]")
    .slice(0, 300);
