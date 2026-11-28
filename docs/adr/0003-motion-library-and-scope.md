# 0003 - Motion Library and Animation Scope

## Status

Accepted - 2026-11-28

## Context

The portfolio will use Next.js, TypeScript and Tailwind CSS. The primary reference uses restrained fade-and-rise reveals, short hover transitions, a rotating role line and continuous marquees. Testimonials and sponsors are not part of the product scope, so their marquees will not be implemented.

The animation system must remain fast, interruptible and maintainable without introducing a second large animation engine.

## Decision

- Use the modern `motion` React library for component choreography, shared layout transitions and interruptible interactions.
- Use CSS transitions for simple hover, focus, colour and transform changes.
- Do not add GSAP in version one.
- Do not implement testimonial, sponsor or technology marquees.
- Use one-time section reveals, short local hover feedback and restrained hero choreography.
- Keep native scrolling and avoid scroll hijacking, large-area parallax or continuous decorative movement.

## Consequences

- The motion implementation stays close to React component state and Next.js rendering.
- Complex timeline sequencing is out of scope unless a future approved feature requires it.
- Animation performance must be validated on real mobile hardware and slower desktop conditions.
- Motion remains enabled for every visitor under ADR 0002; performance and interruption behaviour must compensate for the missing reduced-motion path.

## Alternatives Considered

- **GSAP:** Rejected for version one as unnecessary for the planned interaction scope.
- **CSS only:** Insufficient for orchestrated React state transitions and shared layout behaviour.
- **Web Animations API directly:** Viable for isolated effects but less convenient for the planned component choreography.
