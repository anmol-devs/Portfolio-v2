# Liquid Glass UI

`GlassLens` and its engine are vendored from [Liquid Glass UI](https://liquidglass.onemorethink.dev/docs/tabs), sourced from [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass) under the MIT license in this folder.

The integration keeps the lens, label painting and glass trimming verbatim. The portfolio adaptations are: accepting `[data-glass-option]` so dock items can remain real anchor links, exiting the effect under jsdom, and omitting the off-dock page-reflection pass so route changes stay responsive. The label lens and glass optics are unchanged.
