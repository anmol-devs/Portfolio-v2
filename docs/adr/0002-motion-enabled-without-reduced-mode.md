# 0002 - Motion Enabled for Every Visitor

## Status

Accepted - 2026-11-28

## Context

The Portfolio Owner wants motion and animation available to every visitor so the site retains its intended character across devices. They explicitly rejected adding a reduced-motion mode or an automatic `prefers-reduced-motion` disable path, and requested that animation quality instead be protected through performance optimization.

The primary reference uses restrained fade-and-rise reveals, small hover transitions, a rotating role line and a few continuous marquees. It does not use a cinematic animation timeline or scroll hijacking.

## Decision

- Do not add a reduced-motion mode or `prefers-reduced-motion` override.
- Optimize every animation for smooth execution on desktop and mobile.
- Use transform and opacity for movement whenever possible.
- Keep motion interruptible and preserve normal browser scrolling.
- Avoid flashing, large-area parallax, motion that blocks reading, and non-essential infinite animation.
- Pause continuous animation when it is off-screen, obscured, or not visible.
- Keep touch, keyboard and pointer interaction responsive while animation is running.

## Consequences

- The product will warn that removing reduced-motion support is an accessibility exception.
- The implementation can be fast and visually consistent, but it cannot claim complete motion-accessibility compliance.
- Motion must be tested on real mobile hardware and low-powered desktop conditions, not only in a high-performance desktop browser.
- Any animation that causes dropped frames, input lag or layout shift must be simplified or removed.

## Alternatives Considered

- **Automatic reduced-motion support:** Rejected by the Portfolio Owner.
- **Visible manual motion toggle:** Not selected; motion is intended to remain enabled.
- **Reduced-but-present motion for sensitive visitors:** Rejected in favor of optimized motion for all visitors.
