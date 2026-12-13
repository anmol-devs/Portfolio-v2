# Liquid Glass UI

`GlassLens` and its engine are vendored from [Liquid Glass UI](https://liquidglass.onemorethink.dev/docs/tabs), sourced from [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass) under the MIT license in this folder.

The integration keeps the engine and styles verbatim. The only adaptation is in `glass-lens.tsx`: the option selector also accepts `[data-glass-option]`, so the portfolio can use real anchor links instead of radio/tab controls, and the effect exits early under jsdom for unit tests.
