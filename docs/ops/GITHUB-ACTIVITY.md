# GitHub Activity

## Data Source

The home section reads the public contribution calendar from:

`https://github.com/users/anmol-devs/contributions`

- No personal access token is required.
- The server parses dated contribution counts from GitHub's public calendar HTML.
- Data is cached for approximately six hours under the `github-activity` cache tag.
- If GitHub is unavailable or the markup changes, the page shows a designed unavailable state and a profile link instead of fabricated data.
- The GitHub username is derived from the active GitHub social link in MongoDB, with `siteConfig.githubUsername` as a fallback.

## Contribution Skyline

The interactive 2D/3D chart is adapted from Kedhareswer Naidu's MIT-licensed **Contribution Skyline** component:

`https://21st.dev/@kedhareswer/components/contribution-skyline`

Only the palette is customized to blue. The component retains its hover tooltips, keyboard navigation, legend filtering, drag-to-orbit behavior, responsive stats and flat/skyline toggle.

## MIT License

Copyright (c) Kedhareswer Naidu

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
