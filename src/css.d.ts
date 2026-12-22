import "react";

// lets style={{ "--room": colour }} pass a css custom property
declare module "react" {
  interface CSSProperties {
    [property: `--${string}`]: string | number | undefined;
  }
}
