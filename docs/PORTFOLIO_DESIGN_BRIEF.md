# PERSONAL PORTFOLIO — DESIGN SYSTEM & VISUAL IMPLEMENTATION BRIEF

**Project:** Personal Professional Portfolio  
**Design Direction:** Creative Editorial / Dark Digital  
**Positioning:** Software Engineering × Solution Architecture × Data × IT Strategy  
**Primary Language:** English  
**Secondary Language:** French  
**Architecture:** Hybrid — Immersive Homepage + Dedicated Pages  
**Status:** Approved Design Direction

---

# 1. PROJECT VISION

## 1.1 Objective

Build a distinctive, premium and creative personal portfolio that positions its owner as a multidisciplinary technology professional.

The website must demonstrate the ability to:

- Engineer reliable and scalable software systems.
- Design and reason about software and solution architectures.
- Transform data into actionable business intelligence.
- Understand IT infrastructure, security and technical operations.
- Translate business challenges into effective technology solutions.

This must not look like a generic developer portfolio or an online CV.

It must feel like a carefully designed personal digital identity.

## 1.2 Brand Positioning

**Core concept:** Engineering meets creativity.

**Brand statement:**

"I design, engineer and improve digital systems that solve meaningful problems."

**Professional identity:**

- Software Engineering
- Solution Architecture
- Data & Analytics
- IT Strategy
- Digital Transformation

Do not position the owner exclusively as a frontend developer or a backend developer.

The identity must communicate technical versatility, architectural thinking and business understanding.

## 1.3 Target Audience

1. International technology recruiters.
2. CTOs and engineering managers.
3. Companies looking for technical consultants.
4. Founders and entrepreneurs.
5. Potential clients and collaborators.

The website must communicate credibility within the first few seconds.

---

# 2. ART DIRECTION

## 2.1 Visual Concept

Create a dark editorial digital experience combining:

- Oversized typography.
- Asymmetric layouts.
- Strong visual hierarchy.
- Structured grids.
- Abstract technological imagery.
- Subtle technical references.
- Controlled animations.
- Generous negative space.

The design should feel creative, sophisticated, confident and contemporary.

Reference the visual language of experimental digital studios, editorial design and premium creative developer portfolios.

Avoid excessive cyberpunk aesthetics, generic dashboard visuals and conventional corporate templates.

## 2.2 Design Principles

### Principle A — Typography First

Typography is the primary visual element.

Use large headlines, expressive line breaks, strong contrast in font weights and carefully controlled text widths.

### Principle B — Structured Experimentation

Layouts may be asymmetric and unconventional, but must remain readable and consistent.

### Principle C — Technical Identity

Use visual references to:

- System architecture.
- Networks and connections.
- Data flows.
- Infrastructure.
- Distributed systems.
- Digital abstractions.

These elements should support the content rather than become decorative noise.

### Principle D — Purposeful Motion

Animations must improve the experience, establish hierarchy or communicate transitions.

Never animate elements simply because animation is possible.

---

# 3. DESIGN SYSTEM

## 3.1 Color Palette

Use the Forest Digital palette.

### Primary colors

| Token            | HEX     | Usage                       |
| ---------------- | ------- | --------------------------- |
| Background       | #101512 | Main page background        |
| Surface          | #171F1A | Cards and elevated surfaces |
| Surface Elevated | #202B24 | Hover states and panels     |
| Forest Green     | #1F5140 | Brand color                 |
| Mint Green       | #6CC3A2 | Primary accent              |
| Ivory            | #E9E8E0 | Main text                   |
| Muted Text       | #A2ADA5 | Secondary text              |
| Border           | #29352D | Dividers and borders        |
| Acid Green       | #D6FF58 | Rare visual highlights      |

### Color rules

- Use #101512 as the dominant background.
- Use #E9E8E0 for primary typography.
- Use #6CC3A2 for important interactive elements.
- Use #1F5140 for larger brand surfaces.
- Use #D6FF58 sparingly for special highlights.
- Maintain sufficient contrast for accessibility.
- Do not use gradients everywhere.

## 3.2 Typography

Recommended font system:

| Role      | Font          | Usage                                  |
| --------- | ------------- | -------------------------------------- |
| Display   | Space Grotesk | Hero and major headings                |
| Body      | Inter         | Paragraphs and interface               |
| Technical | IBM Plex Mono | Metadata, labels and technical details |

Use locally hosted or optimized font assets where possible.

### Type scale

| Element       | Desktop target |
| ------------- | -------------- |
| Hero headline | 88–144px       |
| H1            | 64–88px        |
| H2            | 44–64px        |
| H3            | 28–36px        |
| Body large    | 18–20px        |
| Body          | 15–17px        |
| Small labels  | 11–13px        |

Use fluid typography with CSS clamp().

On mobile, prioritize readability and intentional line breaks rather than simply scaling desktop typography down.

## 3.3 Layout and Grid

- Maximum content width: 1440px.
- Main desktop container: approximately 90% viewport width.
- Desktop grid: 12 columns.
- Tablet grid: 8 columns.
- Mobile grid: 4 columns.
- Desktop horizontal spacing: 48–80px.
- Mobile horizontal spacing: 20–24px.
- Use generous vertical spacing between sections.

Use asymmetric compositions where they improve storytelling.

## 3.4 Borders and Surfaces

- Prefer subtle 1px borders.
- Avoid excessive shadows.
- Use moderate corner radii.
- Keep card surfaces understated.
- Use borders and typography to establish hierarchy.

---

# 4. SITEMAP & INFORMATION ARCHITECTURE

The architecture is hybrid.

The homepage acts as the central narrative and discovery experience. Dedicated pages provide detailed information.

## 4.1 Global Navigation

Main navigation:

- Home
- Work
- About
- Expertise
- Insights
- Contact

Additional controls:

- Language switcher: EN / FR
- Availability indicator
- Download CV
- Mobile navigation menu

Navigation must remain lightweight and unobtrusive.

## 4.2 Homepage — /

The homepage must be a complete professional introduction.

### Section 01 — Hero

Purpose: establish identity and positioning immediately.

Suggested content:

Eyebrow:
`SOFTWARE ENGINEERING / ARCHITECTURE / DATA`

Main headline:

"I BUILD DIGITAL SYSTEMS THAT MATTER."

Supporting text:

"I transform complex challenges into reliable, scalable and meaningful technology solutions."

Primary CTA:
`EXPLORE MY WORK`

Secondary CTA:
`LET'S CONNECT`

Additional information:

- Location: Lomé, Togo.
- Availability status, only when accurate.
- Social links.

Visual direction:

- Oversized typography.
- Strong line breaks.
- Abstract visual composition.
- Subtle motion.
- Editorial layout.

The headline must remain the primary visual focus.

### Section 02 — Introduction

Headline:

"Beyond writing code."

Explain the multidisciplinary approach to technology.

Focus on the intersection between engineering, systems thinking, data and business.

### Section 03 — Selected Work

Display 3–5 featured projects.

Each project preview should include:

- Project name.
- Category.
- Short description.
- Role.
- Technology stack.
- Cover image or custom visual.
- Link to dedicated case study.

Use varied project card layouts rather than identical repetitive cards.

### Section 04 — Expertise

Present five domains:

1. Software Engineering.
2. Solution Architecture.
3. Data Engineering & Analytics.
4. IT Infrastructure & Systems.
5. Technology Strategy & Digital Transformation.

Each domain must have a short explanation and relevant capabilities.

### Section 05 — Approach

Explain the working methodology:

1.  Understand the problem.
2.  Define the solution.
3.  Design the architecture.
4.  Build and validate.
5.  Improve and scale.

Visualize this as an editorial process or structured sequence.

### Section 06 — Experience

Display professional experience in a timeline format.

Include:

- Organization.
- Role.
- Period.
- Main responsibilities.
- Selected achievements.

Use factual, verifiable information only.

### Section 07 — Insights

Show 2–3 articles or technical reflections.

This section can be hidden until real content is available.

### Section 08 — Contact CTA

Headline:

"Have a challenge in mind?"

Supporting text:

"Let's turn your ideas into working solutions."

Include:

- Email contact.
- LinkedIn.
- GitHub.
- Contact page link.

### Section 09 — Footer

Include:

- Personal identity.
- Navigation.
- Social links.
- Language selector.
- Copyright.
- Back to top.

---

# 5. DEDICATED PAGES

## 5.1 Work — /work

Purpose: present all selected professional and personal projects.

Features:

- Project grid.
- Category filters.
- Featured projects.
- Project metadata.
- Links to case studies.

Possible categories:

- Fintech & Finance.
- SaaS & Platforms.
- Software Engineering.
- Architecture & Infrastructure.
- Data & Analytics.
- Digital Transformation.

Do not display fictional projects or fabricated achievements.

## 5.2 Project Case Study — /work/[slug]

Every case study should use a consistent structure.

1. Project introduction.
2. Business context.
3. Problem statement.
4. Objectives.
5. My role and responsibilities.
6. Proposed solution.
7. System architecture.
8. Technical decisions.
9. Implementation details.
10. Challenges and trade-offs.
11. Results and measurable impact, when available.
12. Lessons learned.
13. Related projects.

Visual requirements:

- Large project cover.
- Architecture diagrams where relevant.
- Technical annotations.
- Screenshots and implementation visuals.
- Clear typography.
- Structured technical metadata.

Architecture diagrams must be understandable and must represent actual project decisions.

## 5.3 About — /about

Purpose: tell the professional story.

Sections:

- Professional introduction.
- Career journey.
- Philosophy.
- Technical and business perspective.
- Experience.
- Education and certifications, where verified.
- CV download.
- Contact CTA.

Avoid generic personal branding statements.

## 5.4 Expertise — /expertise

Provide deeper explanations of each professional domain.

Each domain should include:

- Description.
- Problems addressed.
- Capabilities.
- Technologies and tools.
- Relevant projects.

## 5.5 Insights — /insights

An optional editorial section for technical articles, architecture discussions, data and technology reflections.

Each article has:

- Title.
- Category.
- Publication date.
- Reading time.
- Cover image or graphic.
- Article content.

## 5.6 Contact — /contact

Provide:

- Professional introduction.
- Contact form.
- Email address.
- LinkedIn.
- GitHub.
- Relevant collaboration context.

The contact form should have validation, loading, success and error states.

---

# 6. COMPONENT SYSTEM

Build reusable components.

### Global components

- SiteHeader
- SiteFooter
- MobileNavigation
- LanguageSwitcher
- AvailabilityIndicator
- PageTransition
- SectionHeading
- EyebrowLabel
- MagneticButton (optional)
- SocialLinks

### Homepage components

- HeroSection
- IntroSection
- SelectedWork
- ProjectCard
- ExpertiseGrid
- ApproachSection
- ExperienceTimeline
- InsightsPreview
- ContactCTA

### Project components

- ProjectHero
- ProjectMetadata
- CaseStudySection
- ArchitectureDiagram
- TechnologyList
- ProjectGallery
- RelatedProjects

### Interaction components

- CustomCursor (desktop only, optional)
- ScrollProgress
- RevealOnScroll
- TextReveal
- ImageHoverEffect
- SmoothAnchorNavigation

All interactions must have accessible fallbacks.

---

# 7. MOTION DESIGN

Use Motion for React and GSAP selectively.

### Hero animation

- Headline enters through a subtle staggered reveal.
- Supporting text appears after the headline.
- CTA elements follow.
- Background graphics move subtly.

### Scroll interactions

- Section headings reveal progressively.
- Project visuals use restrained hover transitions.
- Timeline elements animate as they enter the viewport.

### Navigation

- Smooth transitions between pages.
- Active navigation state.
- Subtle menu transitions.

### Performance rules

- Respect prefers-reduced-motion.
- Avoid excessive scroll hijacking.
- Avoid expensive continuous animations.
- Prefer transform and opacity.
- Do not delay content visibility for animation.
- Never compromise mobile usability.

---

# 8. RESPONSIVE DESIGN

Support:

- Mobile: 320–767px.
- Tablet: 768–1023px.
- Desktop: 1024–1439px.
- Large desktop: 1440px and above.

Mobile requirements:

- Single-column layouts where appropriate.
- Readable typography.
- Touch-friendly controls.
- Simplified animation.
- No custom cursor.
- No horizontal overflow.
- Functional navigation.
- Optimized images.

The mobile experience must be designed intentionally, not treated as a reduced desktop version.

---

# 9. INTERNATIONALIZATION

English is the default language.

French is the secondary language.

Requirements:

- Fully translated navigation.
- Translated page content.
- Translated project case studies.
- Correct language-specific metadata.
- Language-aware URLs.
- Appropriate HTML lang attribute.
- Localized dates where necessary.

Recommended URL structure:

- /en/
- /en/work/
- /en/about/
- /fr/
- /fr/work/
- /fr/about/

Use Next.js internationalization conventions or a dedicated localization library.

Do not mix English and French content on the same page.

---

# 10. TECHNICAL IMPLEMENTATION

Recommended stack:

- Next.js App Router.
- TypeScript.
- Tailwind CSS.
- shadcn/ui where appropriate.
- Motion for React.
- GSAP for advanced animation.
- React Three Fiber only if a genuine 3D feature is justified.
- Resend for contact form delivery.
- Vercel for deployment.

Architecture guidelines:

- Server Components by default.
- Client Components only for interactive elements.
- Reusable design tokens.
- Structured project content.
- Centralized translations.
- Semantic HTML.
- Proper metadata.
- Optimized images and fonts.
- Environment variables for secrets.
- No unnecessary backend complexity.

Keep project content easy to update.

Do not introduce a CMS unless there is a demonstrated need.

---

# 11. ACCESSIBILITY, SEO & PERFORMANCE

Accessibility:

- Semantic HTML.
- Keyboard navigation.
- Visible focus states.
- Appropriate color contrast.
- Descriptive alt text.
- Accessible form labels.
- Reduced-motion support.

SEO:

- Unique metadata per page.
- Open Graph images.
- Canonical URLs.
- Sitemap.xml.
- robots.txt.
- Structured data where relevant.
- Correct hreflang configuration.
- Descriptive URLs.

Performance:

- Optimize images with Next.js Image.
- Lazy-load below-the-fold media.
- Avoid unnecessary client-side JavaScript.
- Prevent layout shifts.
- Optimize fonts.
- Monitor Core Web Vitals.

Targets:

- Lighthouse Performance: 90+.
- Accessibility: 95+.
- Best Practices: 95+.
- SEO: 95+.

These are project targets, not guaranteed results.

---

# 12. CONTENT & AUTHENTICITY RULES

Critical requirements:

- Do not invent work experience.
- Do not invent employers.
- Do not invent project results.
- Do not invent certifications.
- Do not exaggerate technical proficiency.
- Do not publish confidential company information.
- Do not display fabricated testimonials.
- Do not claim availability unless confirmed.

Use editable content placeholders for missing information.

Prioritize real projects and actual technical contributions.

Potential projects to evaluate for inclusion:

- DjaiFlow — Personal Finance & Investment Platform.
- FAYCE — SaaS Platform.
- African SaaS Ecosystem — Business Software Platform.
- FACAM Supply Chain — Procurement Automation.
- Other verified professional projects.

The agent must validate which projects are ready for public presentation before publishing them.

---

# 13. DEVELOPMENT WORKFLOW

Implement in phases.

### Phase 1 — Foundation

- Project setup.
- Design tokens.
- Typography.
- Global layout.
- Navigation.
- Internationalization.

### Phase 2 — Homepage

- Hero.
- Introduction.
- Selected projects.
- Expertise.
- Experience.
- Contact.
- Footer.

### Phase 3 — Inner Pages

- Work listing.
- Project case studies.
- About.
- Expertise.
- Insights.
- Contact.

### Phase 4 — Motion & Refinement

- Transitions.
- Scroll reveals.
- Hover interactions.
- Responsive refinements.
- Accessibility.

### Phase 5 — Optimization & Deployment

- SEO.
- Performance.
- Security.
- Testing.
- Deployment.

Do not begin with complex animations or 3D elements before the information architecture and visual foundation are stable.

---

# 14. ACCEPTANCE CRITERIA

The project is considered complete when:

1. The homepage communicates the professional identity immediately.
2. The visual direction is consistent across all pages.
3. The hero is typography-led.
4. The dark Forest Digital palette is correctly implemented.
5. All navigation links work.
6. English and French versions are functional.
7. Project case studies have dedicated URLs.
8. All responsive breakpoints are tested.
9. Animations respect accessibility preferences.
10. The contact form works.
11. Metadata and SEO are implemented.
12. No fictional professional claims are published.
13. No horizontal overflow or major layout shifts occur.
14. Performance and accessibility targets are evaluated.

---

# 15. FINAL CREATIVE DIRECTION

The final experience should feel like a blend of:

- An experimental digital design studio.
- A premium editorial publication.
- A technology professional's personal identity.
- A technical knowledge portfolio.

**The website must be memorable without becoming distracting, technical without becoming intimidating, and creative without sacrificing credibility.**

The guiding principle:

"Don't just show what I build. Show how I think, how I design systems, and how I turn complexity into solutions."

**END OF DESIGN & IMPLEMENTATION BRIEF**
