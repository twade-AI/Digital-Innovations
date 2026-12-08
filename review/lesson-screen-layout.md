# Lesson fullscreen and responsive review

The viewer opens in reading mode, either in browser fullscreen following a lesson click or in a viewport-filling fallback when the browser refuses the Fullscreen API. Reading mode preserves text size and scrolls long content. The Removes investigation pages intentionally do not offer whole-page shrinking, which would make their controls difficult to use.

The review found two failures: narrow lab controls and cards extended beyond a 320px viewport; at doubled text sizes, long lesson headings could consume almost the entire height. The shared styles now wrap activity content, give narrow sliders their own row, and limit the header height with scrolling so the lesson area remains available. Text and controls are not scaled down. The standalone Passport and offline shell are updated too.

`tests/lesson-screen-browser.cjs` exercises all 181 Removes screens, 27 screens from four Passport lessons, 41 screens from three parent lessons and 31 screens from three specialist AEP lessons. It tests 1920×1080, 1366×768, 768×1024, 1024×768, 390×844, 844×390, 320×568, and 320×800 with the root text size doubled. Assertions cover fullscreen fallback, horizontal lesson overflow, remaining content height, footer position and JavaScript errors. It changes slide indices directly to inspect layout; the separate progression tests cover pupil navigation gates.

A separate Chromium check confirmed native fullscreen from a real lesson-card click. Desktop, phone landscape and doubled-text screenshots were inspected. These are browser viewport tests, not a claim that every physical screen or browser has been tested. Physical iPhone/iPad Safari, browser chrome changes and on-screen keyboards remain device checks.
